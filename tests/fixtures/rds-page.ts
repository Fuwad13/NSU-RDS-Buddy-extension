export interface FixtureRow {
  semester?: string;
  year?: string;
  code: string;
  title?: string;
  credits?: string;
  grade?: string;
  faculty?: string;
}

const SEMESTER_HEADERS = [
  "Semester Name",
  "Year",
  "Course Code",
  "Section",
  "Faculty Code",
  "Faculty Name",
  "Credit",
  "Course Title",
  "Grade",
  "Cr.Count",
  "Cr.Passed",
];

const table = (headers: string[], rows: string[][]) =>
  `<table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>` +
  `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

export function rdsPage(rows: FixtureRow[]): string {
  const semesterRows = rows.map((r) => {
    const credits = r.credits ?? "3.0";
    return [
      r.semester ?? "",
      r.year ?? "",
      r.code,
      "1",
      "ABC",
      r.faculty ?? "",
      credits,
      r.title ?? `Title ${r.code}`,
      r.grade ?? "",
      credits,
      credits,
    ];
  });
  return `<!doctype html><html><body><div class="container"><div class="hist-grades">${[
    table(
      ["Student Name", "Student ID", "CGPA"],
      [["Test Student", "0000000000", "3.00"]],
    ),
    table(
      ["Course Code", "Credit", "Course Title", "Course Grade"],
      [["ENG102", "3.0", "Introduction to Composition", ""]],
    ),
    table(
      ["Course Code", "Credit", "Course Title"],
      [["BIO103", "3.0", "Biology I"]],
    ),
    table(SEMESTER_HEADERS, semesterRows),
  ].join("")}</div></div></body></html>`;
}

export const pages = {
  typical: [
    {
      semester: "Fall",
      year: "2023",
      code: "ENG103",
      grade: "A-",
      faculty: "Dr. Rahman",
    },
    { code: "MAT130", grade: "W", faculty: "Dr. Karim" },
    {
      semester: "Spring",
      year: "2023",
      code: "CSE115",
      grade: "C",
      faculty: "Dr. Alam",
    },
    { code: "CSE115L", grade: "B+", credits: "1.0", faculty: "Dr. Alam" },
    { code: "MAT120", grade: "B", faculty: "Dr. Karim" },
    {
      semester: "Summer",
      year: "2023",
      code: "CSE115",
      grade: "A",
      faculty: "Dr. Alam",
    },
    {
      semester: "Intersession",
      year: "2023",
      code: "PHY107",
      grade: "D+",
      faculty: "Dr. Das",
    },
  ],
  inProgress: [
    {
      semester: "Spring",
      year: "2024",
      code: "CSE225",
      grade: "A",
      faculty: "Dr. Alam",
    },
    { semester: "Summer", year: "2024", code: "CSE299" },
    { code: "CSE311", grade: "I" },
  ],
  noFaculty: [
    { semester: "Spring", year: "2024", code: "CSE225", grade: "A" },
    { semester: "Summer", year: "2024", code: "MAT250", grade: "B" },
  ],
  zeroSemester: [
    {
      semester: "Spring",
      year: "2024",
      code: "CSE225",
      grade: "F",
      faculty: "Dr. Alam",
    },
    {
      semester: "Summer",
      year: "2024",
      code: "MAT250",
      grade: "A",
      faculty: "Dr. Karim",
    },
  ],
  markup: [
    {
      semester: "Spring",
      year: "2024",
      code: "CSE225",
      grade: "A",
      faculty: "Dr. &lt;i&gt;Alam&lt;/i&gt;",
      title: "Data &lt;b&gt;Structures&lt;/b&gt; &amp; Algorithms",
    },
  ],
  empty: [],
} satisfies Record<string, FixtureRow[]>;

export type PageName = keyof typeof pages;
