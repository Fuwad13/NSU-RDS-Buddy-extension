export const GRADE_POINTS: Readonly<Record<string, number | null>> = {
  A: 4.0,
  "A-": 3.7,
  "B+": 3.3,
  B: 3.0,
  "B-": 2.7,
  "C+": 2.3,
  C: 2.0,
  "C-": 1.7,
  "D+": 1.3,
  D: 1.0,
  F: 0.0,
  W: null,
  I: null,
  X: null,
};

export const GRADE_ORDER: readonly string[] = [
  "A",
  "A-",
  "B+",
  "B",
  "B-",
  "C+",
  "C",
  "C-",
  "D+",
  "D",
  "F",
  "W",
  "I",
  "X",
];

export const GRADE_COLORS: Readonly<Record<string, string>> = {
  A: "#28a745",
  "A-": "#5cb85c",
  "B+": "#2780e3",
  B: "#4a90e2",
  "B-": "#7fb3e6",
  "C+": "#f0ad4e",
  C: "#ec971f",
  "C-": "#d58512",
  "D+": "#ff9800",
  D: "#f57c00",
  F: "#d9534f",
  W: "#95a5a6",
  I: "#7f8c8d",
  X: "#bdc3c7",
};

export function gradePoint(grade: string | null | undefined): number | null {
  return grade ? (GRADE_POINTS[grade] ?? null) : null;
}
