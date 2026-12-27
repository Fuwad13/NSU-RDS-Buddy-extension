import { cloneCourses } from "../../core/courses";
import { calculateCgpa } from "../../core/gpa";
import type { Course } from "../../core/types";
import { mountAddCourseModal } from "./add-course-modal";
import { updateResult } from "./result";
import { renderCourseTable } from "./table";

export { createWhatIfPanel } from "./panel";

export function mountWhatIf(originals: readonly Course[]): void {
  const panel = document.getElementById("whatif-panel");
  const resultElement = document.getElementById("whatif-result");
  const resetButton = document.getElementById("reset-grades");
  const addButton = document.getElementById("add-course");
  if (!panel || !resultElement || !resetButton || !addButton) {
    throw new Error("[NSU RDS Buddy] What-if panel is not on the page.");
  }

  let courses = cloneCourses(originals);
  const currentCgpa = calculateCgpa(originals);

  const render = () => renderCourseTable(courses, originals, currentCgpa);
  const update = () => updateResult(courses, originals, currentCgpa);

  render();
  resultElement.innerText = currentCgpa;

  panel.addEventListener("change", (event) => {
    if (!(event.target instanceof Element)) return;
    if (event.target.matches(".grade-select, .credit-input")) update();
  });

  panel.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;

    const removeButton = event.target.closest<HTMLElement>(".remove-course");
    if (removeButton) {
      courses.splice(Number(removeButton.dataset.idx), 1);
      render();
      update();
      return;
    }

    const resetGradeButton = event.target.closest<HTMLElement>(".reset-grade");
    if (resetGradeButton) {
      const course = courses[Number(resetGradeButton.dataset.idx)];
      if (!course) return;
      course.grade = resetGradeButton.dataset.originalGrade ?? null;
      render();
      update();
    }
  });

  resetButton.addEventListener("click", () => {
    courses = cloneCourses(originals);
    render();
    resultElement.style.color = "#4285f4";
    resultElement.innerText = currentCgpa;
  });

  const modal = mountAddCourseModal((course) => {
    courses.push(course);
    render();
    update();
  });
  addButton.addEventListener("click", () => modal.open());
}
