import { fillMissingSemesters, sortCourses } from "../core/semesters";
import type { Course } from "../core/types";

const SEMESTER_COLUMN_COUNT = 11;

function getHeaders(table: HTMLTableElement): string[] {
  return Array.from(table.querySelectorAll("thead th"), (th) =>
    (th.textContent ?? "").trim().toLowerCase(),
  );
}

function isSemesterTable(table: HTMLTableElement): boolean {
  const headers = getHeaders(table);
  return (
    headers.includes("semester name") &&
    headers.includes("course code") &&
    headers.some((header) => header.includes("cr.count"))
  );
}

function parseCourseRow(row: HTMLTableRowElement): Course | null {
  const cells = Array.from(row.querySelectorAll("td"), (cell) =>
    (cell.textContent ?? "").trim(),
  );
  if (cells.length < SEMESTER_COLUMN_COUNT) return null;
  const [
    semester = "",
    year = "",
    code = "",
    section = "",
    facultyCode = "",
    facultyName = "",
    credits = "",
    title = "",
    grade = "",
    crCount = "",
    crPassed = "",
  ] = cells;
  return {
    semester: semester || null,
    year: year || null,
    code,
    section,
    facultyCode,
    facultyName,
    credits: parseFloat(credits),
    title,
    grade: grade || null,
    crCount: parseFloat(crCount),
    crPassed: parseFloat(crPassed),
  };
}

export function parseSemesterCourses(root: ParentNode): Course[] {
  const table = Array.from(root.querySelectorAll("table")).find(
    isSemesterTable,
  );
  if (!table) return [];

  const courses: Course[] = [];
  table.querySelectorAll<HTMLTableRowElement>("tbody tr").forEach((row) => {
    if (
      row.classList.contains("divider-td") ||
      row.classList.contains("summary-row")
    ) {
      return;
    }
    try {
      const course = parseCourseRow(row);
      if (course) courses.push(course);
    } catch (error) {
      console.warn("Skipping malformed table row:", error, row);
    }
  });
  return sortCourses(fillMissingSemesters(courses));
}
