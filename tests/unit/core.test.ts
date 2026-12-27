import { expect, test } from "vitest";
import { cloneCourses } from "../../src/core/courses";
import { calculateCgpa, calculateSemesterTrend } from "../../src/core/gpa";
import {
  semesterRank,
  fillMissingSemesters,
  sortCourses,
  sortSemesterKeys,
} from "../../src/core/semesters";
import {
  calculateCreditLoad,
  calculateFacultyStats,
  calculateGradeDistribution,
} from "../../src/core/stats";
import type { Course } from "../../src/core/types";

const c = (
  semester: string,
  code: string,
  grade: string | null,
  credits = 3,
  facultyName = "",
): Course => ({
  semester,
  year: "2023",
  code,
  title: code,
  grade,
  credits,
  facultyName,
});

const typical = [
  c("Spring", "CSE115", "C", 3, "Dr. Alam"),
  c("Spring", "CSE115L", "B+", 1, "Dr. Alam"),
  c("Spring", "MAT120", "B", 3, "Dr. Karim"),
  c("Summer", "CSE115", "A", 3, "Dr. Alam"),
  c("Fall", "ENG103", "A-", 3, "Dr. Rahman"),
  c("Fall", "MAT130", "W", 3, "Dr. Karim"),
  c("Intersession", "PHY107", "D+", 3, "Dr. Das"),
];

test("best attempt counts for a retake", () => {
  expect(calculateCgpa(typical)).toBe("3.02");
});

test("F counts as zero", () => {
  expect(calculateCgpa([c("Spring", "A1", "F"), c("Spring", "B1", "A")])).toBe(
    "2.00",
  );
});

test("W, I, X, missing and unknown grades are ignored", () => {
  const uncounted = ["W", "I", "X", null, "", "null"].map((grade, i) =>
    c("Fall", `UNC${i}`, grade),
  );
  expect(calculateCgpa([...typical, ...uncounted])).toBe("3.02");
});

test("nothing countable gives a dash", () => {
  expect(calculateCgpa([])).toBe("—");
});

test("semester trend", () => {
  expect(calculateSemesterTrend(typical)).toEqual({
    semesters: ["Spring 2023", "Summer 2023", "Fall 2023", "Intersession 2023"],
    cgpaValues: [2.61, 3.47, 3.54, 3.02],
    semesterGPAs: [2.61, 4, 3.7, 1.3],
    totalCredits: [7, 7, 10, 13],
    semesterCredits: [7, 3, 3, 3],
    courseCounts: [3, 1, 1, 1],
  });
});

test("credit load includes W", () => {
  expect(calculateCreditLoad(typical).credits).toEqual([7, 3, 6, 3]);
});

test("grade distribution", () => {
  const { grades, data } = calculateGradeDistribution(typical);
  expect(grades).toEqual(["A", "A-", "B+", "B", "C", "D+", "W"]);
  expect(data).toEqual([1, 1, 1, 1, 1, 1, 1]);
});

test("faculty order and average", () => {
  const stats = calculateFacultyStats(typical);
  expect(stats.map((f) => f.name)).toEqual([
    "Dr. Rahman",
    "Dr. Alam",
    "Dr. Karim",
    "Dr. Das",
  ]);
  expect(stats.map((f) => f.avg)).toEqual([3.7, 3.04, 3, 1.3]);
});

test("faculty course labels", () => {
  const alam = calculateFacultyStats(typical).find(
    (f) => f.name === "Dr. Alam",
  );
  expect(alam?.courses).toEqual(["CSE115 (C)", "CSE115L (B+)", "CSE115 (A)"]);
});

test("semester rank", () => {
  expect(
    ["Spring", "Summer", "Fall", "Intersession", "Winter", null].map(
      semesterRank,
    ),
  ).toEqual([1, 2, 3, 4, 5, 5]);
});

test("inputs are not changed", () => {
  const before = structuredClone(typical);
  const keys = ["Fall 2023", "Spring 2023"];
  calculateCgpa(typical);
  calculateSemesterTrend(typical);
  calculateCreditLoad(typical);
  calculateGradeDistribution(typical);
  calculateFacultyStats(typical);
  cloneCourses(typical);
  fillMissingSemesters(typical);
  sortCourses(typical);
  sortSemesterKeys(keys);
  expect(typical).toEqual(before);
  expect(keys).toEqual(["Fall 2023", "Spring 2023"]);
});
