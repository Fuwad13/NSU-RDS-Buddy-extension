import { expect, test } from "vitest";
import { parseSemesterCourses } from "../../src/rds/parser";
import { pages, rdsPage, type FixtureRow } from "../fixtures/rds-page";

function load(rows: FixtureRow[]): Element {
  document.documentElement.innerHTML = rdsPage(rows);
  const root = document.querySelector(".hist-grades");
  if (!root) throw new Error("fixture has no .hist-grades");
  return root;
}

test("fills blanks, then sorts", () => {
  const courses = parseSemesterCourses(load(pages.typical));
  expect(courses.map((c) => c.code)).toEqual([
    "CSE115",
    "CSE115L",
    "MAT120",
    "CSE115",
    "ENG103",
    "MAT130",
    "PHY107",
  ]);
});

test("blank semester inherits from the row above", () => {
  const courses = parseSemesterCourses(load(pages.typical));
  expect(courses.find((c) => c.code === "MAT130")).toMatchObject({
    semester: "Fall",
    year: "2023",
  });
});

test("reads every column of a full row", () => {
  expect(parseSemesterCourses(load(pages.typical))[0]).toEqual({
    semester: "Spring",
    year: "2023",
    code: "CSE115",
    section: "1",
    facultyCode: "ABC",
    facultyName: "Dr. Alam",
    credits: 3,
    title: "Title CSE115",
    grade: "C",
    crCount: 3,
    crPassed: 3,
  });
});

test("missing grade is null", () => {
  const courses = parseSemesterCourses(load(pages.inProgress));
  expect(courses.find((c) => c.code === "CSE299")?.grade).toBeNull();
});

test("no rows gives no courses", () => {
  expect(parseSemesterCourses(load(pages.empty))).toEqual([]);
});

test("no semester table gives no courses", () => {
  expect(parseSemesterCourses(document.createElement("div"))).toEqual([]);
});

test("short, divider and summary rows are left out", () => {
  const root = load(pages.noFaculty);
  const row = root.querySelector("table:last-of-type tbody tr");
  if (!row) throw new Error("fixture has no semester rows");
  const short = document.createElement("tr");
  short.innerHTML = "<td>Fall</td>".repeat(10);
  const divider = row.cloneNode(true) as Element;
  divider.className = "divider-td";
  const summary = row.cloneNode(true) as Element;
  summary.className = "summary-row";
  row.after(short, divider, summary);
  expect(parseSemesterCourses(root).map((c) => c.code)).toEqual([
    "CSE225",
    "MAT250",
  ]);
});
