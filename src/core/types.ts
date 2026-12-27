export interface Course {
  code: string;
  title: string;
  credits: number;
  grade: string | null;
  semester?: string | null;
  year?: string | null;
  section?: string;
  facultyCode?: string;
  facultyName?: string;
  crCount?: number;
  crPassed?: number;
}

export interface SemesterTrend {
  semesters: string[];
  cgpaValues: number[];
  totalCredits: number[];
  courseCounts: number[];
  semesterCredits: number[];
  semesterGPAs: number[];
}

export interface GradeDistribution {
  grades: string[];
  data: number[];
  colors: string[];
}

export interface CreditLoad {
  semesters: string[];
  credits: number[];
}

export interface FacultyStat {
  name: string;
  avg: number;
  count: number;
  courses: string[];
}
