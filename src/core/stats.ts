import { GRADE_COLORS, GRADE_ORDER, GRADE_POINTS, gradePoint } from "./grades";
import { fillMissingSemesters, sortSemesterKeys } from "./semesters";
import type {
  Course,
  CreditLoad,
  FacultyStat,
  GradeDistribution,
} from "./types";

export function calculateGradeDistribution(
  courses: readonly Course[],
): GradeDistribution {
  const counts: Record<string, number> = {};
  courses.forEach(({ grade }) => {
    if (grade && GRADE_POINTS[grade] !== undefined) {
      counts[grade] = (counts[grade] ?? 0) + 1;
    }
  });

  const distribution: GradeDistribution = { grades: [], data: [], colors: [] };
  GRADE_ORDER.forEach((grade) => {
    const count = counts[grade];
    const color = GRADE_COLORS[grade];
    if (!count || !color) return;
    distribution.grades.push(grade);
    distribution.data.push(count);
    distribution.colors.push(color);
  });
  return distribution;
}

export function calculateCreditLoad(courses: readonly Course[]): CreditLoad {
  const totals: Record<string, number> = {};
  fillMissingSemesters(courses).forEach(({ semester, year, credits }) => {
    if (!semester || !year) return;
    if (!credits || credits <= 0) return;
    const key = `${semester} ${year}`;
    totals[key] = (totals[key] ?? 0) + credits;
  });
  const semesters = sortSemesterKeys(Object.keys(totals));
  return {
    semesters,
    credits: semesters.map((key) => +(totals[key] ?? 0).toFixed(1)),
  };
}

export function calculateFacultyStats(
  courses: readonly Course[],
): FacultyStat[] {
  const stats: Record<
    string,
    { points: number; credits: number; count: number; courses: string[] }
  > = {};
  courses.forEach(({ facultyName, grade, credits, code }) => {
    const name = facultyName?.trim();
    if (!name) return;
    const points = gradePoint(grade);
    if (points === null) return;
    if (!credits || credits <= 0) return;

    const entry = (stats[name] ??= {
      points: 0,
      credits: 0,
      count: 0,
      courses: [],
    });
    entry.points += points * credits;
    entry.credits += credits;
    entry.count += 1;
    entry.courses.push(`${code} (${grade})`);
  });

  return Object.entries(stats)
    .map(([name, entry]) => ({
      name,
      avg: entry.credits > 0 ? +(entry.points / entry.credits).toFixed(2) : 0,
      count: entry.count,
      courses: entry.courses,
    }))
    .sort((a, b) => b.avg - a.avg);
}
