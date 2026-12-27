import { fillMissingSemesters } from "../../core/semesters";
import type {
  Course,
  CreditLoad,
  FacultyStat,
  GradeDistribution,
  SemesterTrend,
} from "../../core/types";

export type ChartMode =
  "both" | "cgpa" | "sgpa" | "distribution" | "credits" | "heatmap" | "faculty";

export interface InsightsData {
  courses: readonly Course[];
  trend: SemesterTrend;
  distribution: GradeDistribution;
  credits: CreditLoad;
  faculty: FacultyStat[];
}

interface SemesterValue {
  key: string;
  value: number;
}

const formatNumber = (n: number, digits = 2) =>
  Number.isFinite(n) ? n.toFixed(digits) : "—";

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

const pairSemesters = (
  semesters: readonly string[],
  values: readonly number[],
): SemesterValue[] =>
  values.map((value, i) => ({ value, key: semesters[i] ?? "" }));

const findHighest = (entries: readonly SemesterValue[]) =>
  entries.reduce((a, b) => (b.value > a.value ? b : a));

const findLowest = (entries: readonly SemesterValue[]) =>
  entries.reduce((a, b) => (b.value < a.value ? b : a));

function cgpaSummary(trend: SemesterTrend): string {
  const cgpas = trend.cgpaValues.filter((v) => v > 0);
  const highest = cgpas.length ? formatNumber(Math.max(...cgpas)) : "—";
  const lowest = cgpas.length ? formatNumber(Math.min(...cgpas)) : "—";
  const avg = cgpas.length ? formatNumber(sum(cgpas) / cgpas.length) : "—";
  return `
        <h4>CGPA Trends</h4>
        <p>Track how your CGPA has progressed over time.</p>
        <p><small>Hover over each point to see details.</small></p>
        <div style="margin-top: 15px;">
          <p>Highest CGPA: <strong>${highest}</strong></p>
          <p>Lowest CGPA: <strong>${lowest}</strong></p>
          <p>Average CGPA: <strong>${avg}</strong></p>
        </div>
      `;
}

function semesterGpaSummary(trend: SemesterTrend): string {
  const valid = pairSemesters(trend.semesters, trend.semesterGPAs).filter(
    ({ value }) => value > 0,
  );
  let bestKey = "—";
  let worstKey = "—";
  let best = "—";
  let worst = "—";
  let avg = "—";
  if (valid.length) {
    const highest = findHighest(valid);
    const lowest = findLowest(valid);
    best = formatNumber(highest.value);
    bestKey = highest.key;
    worst = formatNumber(lowest.value);
    worstKey = lowest.key;
    avg = formatNumber(sum(valid.map(({ value }) => value)) / valid.length);
  }
  return `
        <h4>Semester GPA Trends</h4>
        <p>Per-semester GPA highs and lows.</p>
        <p><small>Hover over each point to see details.</small></p>
        <div style="margin-top: 15px;">
          <p>Best: <strong>${best}</strong> ${best !== "—" ? `<small>(${bestKey})</small>` : ""}</p>
          <p>Worst: <strong>${worst}</strong> ${worst !== "—" ? `<small>(${worstKey})</small>` : ""}</p>
          <p>Average: <strong>${avg}</strong></p>
        </div>
      `;
}

function distributionSummary({ grades, data }: GradeDistribution): string {
  const total = sum(data);
  const distinct = grades.length;
  let mostCommon = "—";
  let mostCommonCount = 0;
  data.forEach((count, i) => {
    if (count > mostCommonCount) {
      mostCommonCount = count;
      mostCommon = grades[i] ?? "—";
    }
  });
  return `
        <h4>Grade Breakdown</h4>
        <p>Your overall grade distribution.</p>
        <p><small>Hover over each slice for details.</small></p>
        <div style="margin-top: 15px;">
          <p>Total courses: <strong>${total}</strong></p>
          <p>Most common: <strong>${mostCommon}</strong>${mostCommonCount > 0 ? ` <small>(${mostCommonCount} course${mostCommonCount !== 1 ? "s" : ""})</small>` : ""}</p>
          <p>Distinct grades: <strong>${distinct}</strong></p>
        </div>
      `;
}

function creditSummary({ semesters, credits }: CreditLoad): string {
  const totalCr = sum(credits);
  let avgCr = "—";
  let maxCr = "—";
  let minCr = "—";
  let maxKey = "";
  let minKey = "";
  if (semesters.length) {
    const entries = pairSemesters(semesters, credits);
    const heaviest = findHighest(entries);
    const lightest = findLowest(entries);
    avgCr = formatNumber(totalCr / semesters.length, 1);
    maxCr = formatNumber(heaviest.value, 1);
    maxKey = heaviest.key;
    minCr = formatNumber(lightest.value, 1);
    minKey = lightest.key;
  }
  return `
        <h4>Credit Summary</h4>
        <p>Credit load across semesters.</p>
        <p><small>Hover over bars for details.</small></p>
        <div style="margin-top: 15px;">
          <p>Total credits: <strong>${formatNumber(totalCr, 1)}</strong></p>
          <p>Avg per semester: <strong>${avgCr}</strong></p>
          <p>Heaviest: <strong>${maxCr}</strong> ${maxKey ? `<small>(${maxKey})</small>` : ""}</p>
          <p>Lightest: <strong>${minCr}</strong> ${minKey ? `<small>(${minKey})</small>` : ""}</p>
        </div>
      `;
}

function heatmapSummary(courses: readonly Course[]): string {
  const semKeys = new Set<string>();
  let totalCourses = 0;
  let totalCr = 0;
  fillMissingSemesters(courses).forEach((c) => {
    if (!c.semester || !c.year) return;
    semKeys.add(`${c.semester} ${c.year}`);
    totalCourses += 1;
    totalCr += c.credits || 0;
  });
  return `
        <h4>Heatmap Overview</h4>
        <p>Your transcript at a glance, colored by grade.</p>
        <p><small>Hover over a tile for course details.</small></p>
        <div style="margin-top: 15px;">
          <p>Semesters: <strong>${semKeys.size}</strong></p>
          <p>Courses: <strong>${totalCourses}</strong></p>
          <p>Total credits: <strong>${formatNumber(totalCr, 1)}</strong></p>
        </div>
      `;
}

function facultySummary(faculty: readonly FacultyStat[]): string {
  const count = faculty.length;
  const best = faculty[0];
  const top = best ? best.name : "—";
  const topAvg = best ? formatNumber(best.avg) : "—";
  const overall = count
    ? formatNumber(sum(faculty.map((f) => f.avg)) / count)
    : "—";
  return `
        <h4>Faculty Insights</h4>
        <p>Average grade earned per faculty.</p>
        <p><small>Hover over bars for the course list.</small></p>
        <div style="margin-top: 15px;">
          <p>Faculty taken: <strong>${count}</strong></p>
          <p>Top: <strong>${topAvg}</strong> ${top !== "—" ? `<small>(${top})</small>` : ""}</p>
          <p>Avg across faculty: <strong>${overall}</strong></p>
        </div>
      `;
}

function summaryFor(mode: ChartMode, data: InsightsData): string {
  switch (mode) {
    case "both":
    case "cgpa":
      return cgpaSummary(data.trend);
    case "sgpa":
      return semesterGpaSummary(data.trend);
    case "distribution":
      return distributionSummary(data.distribution);
    case "credits":
      return creditSummary(data.credits);
    case "heatmap":
      return heatmapSummary(data.courses);
    case "faculty":
      return facultySummary(data.faculty);
  }
}

export function renderSidePanel(mode: ChartMode, data: InsightsData): void {
  const panel = document.getElementById("chart-side-panel");
  if (panel) panel.innerHTML = summaryFor(mode, data);
}
