import { gradePoint } from "./grades";
import { fillMissingSemesters, sortSemesterKeys } from "./semesters";
import type { Course, SemesterTrend } from "./types";

const UNKNOWN_SEMESTER = "Unknown";

export function calculateCgpa(courses: readonly Course[]): string {
  const coursesByCode: Record<string, Course[]> = {};
  courses.forEach((course) => {
    if (gradePoint(course.grade) === null || !(course.credits > 0)) return;
    (coursesByCode[course.code] ??= []).push(course);
  });

  let totalPoints = 0;
  let totalCredits = 0;
  Object.values(coursesByCode).forEach((attempts) => {
    const best = attempts.reduce((a, b) =>
      (gradePoint(b.grade) ?? 0) > (gradePoint(a.grade) ?? 0) ? b : a,
    );
    totalPoints += (gradePoint(best.grade) ?? 0) * best.credits;
    totalCredits += best.credits;
  });
  return totalCredits ? (totalPoints / totalCredits).toFixed(2) : "—";
}

export function calculateSemesterTrend(
  courses: readonly Course[],
): SemesterTrend {
  const semesterGroups: Record<string, Course[]> = {};
  fillMissingSemesters(courses).forEach((course) => {
    if (gradePoint(course.grade) === null) return;
    const key =
      course.semester && course.year
        ? `${course.semester} ${course.year}`
        : UNKNOWN_SEMESTER;
    (semesterGroups[key] ??= []).push(course);
  });

  const keys = Object.keys(semesterGroups);
  const semesterOrder = sortSemesterKeys(
    keys.filter((key) => key !== UNKNOWN_SEMESTER),
  );
  if (keys.includes(UNKNOWN_SEMESTER)) semesterOrder.push(UNKNOWN_SEMESTER);

  const trend: SemesterTrend = {
    semesters: [],
    cgpaValues: [],
    totalCredits: [],
    courseCounts: [],
    semesterCredits: [],
    semesterGPAs: [],
  };
  const bestByCode: Record<string, { points: number; credits: number }> = {};

  semesterOrder.forEach((semesterKey) => {
    const semesterCourses = semesterGroups[semesterKey] ?? [];
    let semesterCredits = 0;
    let semesterPoints = 0;

    semesterCourses.forEach(({ code, credits, grade }) => {
      const points = gradePoint(grade);
      if (points === null || !(credits > 0)) return;
      semesterPoints += points * credits;
      semesterCredits += credits;

      const best = bestByCode[code];
      if (!best || points > best.points) bestByCode[code] = { points, credits };
    });

    let cumulativePoints = 0;
    let cumulativeCredits = 0;
    Object.values(bestByCode).forEach(({ points, credits }) => {
      cumulativePoints += points * credits;
      cumulativeCredits += credits;
    });

    const semesterGpa =
      semesterCredits > 0 ? semesterPoints / semesterCredits : 0;
    const cgpa =
      cumulativeCredits > 0 ? cumulativePoints / cumulativeCredits : 0;

    trend.semesters.push(semesterKey);
    trend.cgpaValues.push(parseFloat(cgpa.toFixed(2)));
    trend.totalCredits.push(cumulativeCredits);
    trend.semesterCredits.push(semesterCredits);
    trend.courseCounts.push(semesterCourses.length);
    trend.semesterGPAs.push(parseFloat(semesterGpa.toFixed(2)));
  });

  return trend;
}
