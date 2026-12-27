import { createHash } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { pages, rdsPage, type PageName } from "../fixtures/rds-page.ts";

const MODES = [
  "cgpa",
  "sgpa",
  "distribution",
  "credits",
  "heatmap",
  "faculty",
  "both",
];
const CHART_READY_MS = 2600;
const CHART_SETTLE_MS = 1300;
const STABLE_FRAMES = 20;

type Snapshots = Map<string, string>;
type Step = [name: string, act: (page: Page) => Promise<unknown>];

const showModes: Step[] = MODES.map((mode) => [
  `mode ${mode}`,
  (p) => p.click(`[data-mode="${mode}"]`),
]);

const addCourse = async (
  p: Page,
  code: string,
  title: string,
  grade: string,
) => {
  await p.click("#add-course");
  await p.waitForFunction(
    () => document.activeElement?.id === "new-course-code",
  );
  await p.fill("#new-course-code", code);
  await p.fill("#new-course-title", title);
  await p.selectOption("#new-course-grade", grade);
  await p.click("#confirm-add-course");
};

const scenarios: [PageName, Step[]][] = [
  [
    "typical",
    [
      ...showModes,
      [
        "raise grade",
        (p) => p.selectOption('.grade-select[data-code="MAT120"]', "A"),
      ],
      [
        "lower grade",
        (p) => p.selectOption('.grade-select[data-code="ENG103"]', "F"),
      ],
      [
        "clear grade",
        (p) => p.selectOption('.grade-select[data-code="PHY107"]', ""),
      ],
      ["reset one row", (p) => p.locator(".reset-grade").first().click()],
      ["reset last row", (p) => p.locator(".reset-grade").last().click()],
      ["remove row", (p) => p.locator(".remove-course").nth(1).click()],
      ["reset all", (p) => p.click("#reset-grades")],
      [
        "add new course",
        (p) => addCourse(p, "cse327", "Software Engineering", "B+"),
      ],
      [
        "edit new credits",
        async (p) => {
          await p.locator(".credit-input:not([disabled])").last().fill("1.5");
          await p.keyboard.press("Tab");
        },
      ],
      ["add planned retake", (p) => addCourse(p, "MAT120", "Calculus I", "A")],
      ["invalid course code", (p) => addCourse(p, "CSE 327", "Spaced", "A")],
      ["escape closes modal", (p) => p.keyboard.press("Escape")],
      ["modal opens", (p) => p.click("#add-course")],
      ["cancel closes modal", (p) => p.click("#cancel-add-course")],
      ["modal reopens", (p) => p.click("#add-course")],
      ["backdrop closes modal", (p) => p.mouse.click(5, 5)],
    ],
  ],
  [
    "inProgress",
    [
      [
        "edit another row",
        (p) => p.selectOption('.grade-select[data-code="CSE225"]', "B"),
      ],
      ["reset ungraded row", (p) => p.locator(".reset-grade").last().click()],
      ...showModes,
    ],
  ],
  ["noFaculty", showModes],
  ["zeroSemester", showModes],
  [
    "markup",
    [
      ...showModes,
      ["remove every row", (p) => p.locator(".remove-course").first().click()],
      ["reset all", (p) => p.click("#reset-grades")],
    ],
  ],
  ["empty", []],
];

const settle = (page: Page, minimumMs: number) =>
  page.evaluate(
    async ([minimum, stableFrames]) => {
      const start = performance.now();
      let previous = "";
      let unchanged = 0;
      while (unchanged < stableFrames || performance.now() - start < minimum) {
        await new Promise(requestAnimationFrame);
        const canvas = document.querySelector<HTMLCanvasElement>("#cgpa-chart");
        const current = canvas?.toDataURL() ?? "";
        unchanged = current === previous ? unchanged + 1 : 0;
        previous = current;
      }
    },
    [minimumMs, STABLE_FRAMES] as const,
  );

const capture = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>("#cgpa-chart");
    return JSON.stringify(
      {
        html: document.body.innerHTML,
        values: Array.from(
          document.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
            "input, select",
          ),
          (el) => el.value,
        ),
        focus: document.activeElement?.id,
        chart: canvas?.toDataURL() ?? null,
      },
      null,
      1,
    );
  });

const unpackedId = (dir: string) =>
  createHash("sha256")
    .update(process.platform === "win32" ? Buffer.from(dir, "utf16le") : dir)
    .digest("hex")
    .slice(0, 32)
    .replace(/./g, (c) => String.fromCharCode(97 + parseInt(c, 16)));

const sortKeys = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, inner]) => [key, sortKeys(inner)]),
  );
};

function readManifest(dir: string) {
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  delete manifest.action.default_title;
  for (const script of manifest.content_scripts) delete script.js;
  return JSON.stringify(sortKeys(manifest), null, 1);
}

function localCopy(source: string) {
  const dir = mkdtempSync(join(tmpdir(), "rds-parity-"));
  cpSync(source, dir, { recursive: true });
  const file = join(dir, "manifest.json");
  writeFileSync(
    file,
    readFileSync(file, "utf8").replaceAll(
      "https://rds3.northsouth.edu/",
      "http://localhost/",
    ),
  );
  return dir;
}

async function record(source: string, port: number): Promise<Snapshots> {
  const snapshots: Snapshots = new Map([["manifest", readManifest(source)]]);
  const dir = localCopy(source);
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    executablePath: process.env.CHROMIUM_PATH,
    viewport: { width: 1280, height: 1600 },
    args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`],
  });
  try {
    for (const [name, steps] of scenarios) {
      const page = await context.newPage();
      const logs: string[] = [];
      page.on("console", (m) => logs.push(`${m.type()}: ${m.text()}`));
      page.on("pageerror", (e) => logs.push(`uncaught: ${e.message}`));
      await page.goto(
        `http://localhost:${port}/students/grade_history/?page=${name}`,
      );
      await settle(page, CHART_READY_MS);
      snapshots.set(`${name} > load`, await capture(page));
      for (const [index, [step, act]] of steps.entries()) {
        await act(page);
        await settle(page, CHART_SETTLE_MS);
        snapshots.set(`${name} > ${index + 1}. ${step}`, await capture(page));
        const canvas = page.locator("#cgpa-chart");
        if (step.startsWith("mode") && (await canvas.isVisible())) {
          await canvas.hover();
          await settle(page, CHART_SETTLE_MS);
          snapshots.set(
            `${name} > ${index + 1}. ${step} tooltip`,
            await capture(page),
          );
        }
      }
      snapshots.set(`${name} > console`, logs.join("\n"));
      await page.close();
    }
    const popup = await context.newPage();
    await popup.setViewportSize({ width: 340, height: 600 });
    await popup.goto(`chrome-extension://${unpackedId(dir)}/popup.html`);
    await popup.waitForTimeout(1000);
    const html = await popup.locator("#popup-root").innerHTML();
    snapshots.set(
      "popup html",
      html
        .replaceAll('src="/', 'src="')
        .replace(/\s*(<[^>]+>)\s*/g, "$1")
        .replace(/\s+/g, " "),
    );
    snapshots.set(
      "popup screenshot",
      (await popup.screenshot({ fullPage: true })).toString("base64"),
    );
  } finally {
    await context.close();
  }
  return snapshots;
}

const [baselineDir, candidateDir] = process.argv.slice(2);
if (!baselineDir || !candidateDir) {
  throw new Error(
    "Usage: node tests/parity/run.ts <baseline dir> <candidate dir>",
  );
}

const server = createServer((request, response) => {
  const name = new URL(request.url ?? "/", "http://localhost").searchParams.get(
    "page",
  );
  response.setHeader("content-type", "text/html; charset=utf-8");
  response.end(name && name in pages ? rdsPage(pages[name as PageName]) : "");
});
await new Promise<void>((resolve) => server.listen(0, resolve));
const { port } = server.address() as AddressInfo;

const [baseline, candidate] = await Promise.all([
  record(baselineDir, port),
  record(candidateDir, port),
]);
server.close();

const out = mkdtempSync(join(tmpdir(), "rds-parity-diff-"));
let failures = 0;
for (const [name, expected] of baseline) {
  const actual = candidate.get(name);
  if (actual === expected) continue;
  failures += 1;
  const file = join(out, name.replace(/[^a-z0-9]+/gi, "-"));
  writeFileSync(`${file}.baseline.txt`, expected);
  writeFileSync(`${file}.candidate.txt`, actual ?? "<missing>");
  console.error(`DIFF  ${name}`);
}
console.log(`${baseline.size - failures}/${baseline.size} snapshots identical`);
if (failures) {
  console.error(`Differences written to ${out}`);
  process.exitCode = 1;
}
