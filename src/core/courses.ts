import type { Course } from "./types";

export function cloneCourses(courses: readonly Course[]): Course[] {
  return JSON.parse(JSON.stringify(courses)) as Course[];
}
