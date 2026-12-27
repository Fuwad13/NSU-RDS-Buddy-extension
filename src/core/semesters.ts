import type { Course } from "./types";

export function semesterRank(name: string | null | undefined): number {
  if (!name) return 5;
  const lower = name.toLowerCase();
  if (lower.includes("spring")) return 1;
  if (lower.includes("summer")) return 2;
  if (lower.includes("fall")) return 3;
  if (lower.includes("intersession")) return 4;
  return 5;
}

export function fillMissingSemesters(courses: readonly Course[]): Course[] {
  let previous: Course | undefined;
  return courses.map((original) => {
    const course = { ...original };
    if (previous) {
      if (!course.semester) course.semester = previous.semester;
      if (!course.year) course.year = previous.year;
    }
    previous = course;
    return course;
  });
}

export function sortCourses(courses: readonly Course[]): Course[] {
  return courses.slice().sort((a, b) => {
    if (!a.year || !b.year) return 0;
    if (!a.semester || !b.semester) return 0;
    const yearDiff = parseInt(a.year) - parseInt(b.year);
    if (yearDiff !== 0) return yearDiff;
    return semesterRank(a.semester) - semesterRank(b.semester);
  });
}

export function sortSemesterKeys(keys: readonly string[]): string[] {
  return keys.slice().sort((a, b) => {
    const [semesterA, yearA = ""] = a.split(" ");
    const [semesterB, yearB = ""] = b.split(" ");
    const yearDiff = parseInt(yearA) - parseInt(yearB);
    if (yearDiff !== 0) return yearDiff;
    return semesterRank(semesterA) - semesterRank(semesterB);
  });
}
