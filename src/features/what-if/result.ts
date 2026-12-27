import { calculateCgpa } from "../../core/gpa";
import type { Course } from "../../core/types";

export function updateResult(
  courses: Course[],
  originals: readonly Course[],
  currentCgpa: string,
): void {
  document
    .querySelectorAll<HTMLSelectElement>("#course-inputs .grade-select")
    .forEach((select) => applyGrade(select, courses, originals));

  document
    .querySelectorAll<HTMLInputElement>("#course-inputs .credit-input")
    .forEach((input) => {
      if (input.disabled) return;
      const course = courses[Number(input.dataset.idx)];
      if (course) course.credits = parseFloat(input.value) || 0;
    });

  renderResult(parseFloat(calculateCgpa(courses)), parseFloat(currentCgpa));
}

function applyGrade(
  select: HTMLSelectElement,
  courses: Course[],
  originals: readonly Course[],
): void {
  const course = courses[Number(select.dataset.idx)];
  const row = select.closest("tr");
  if (!course || !row) return;
  course.grade = select.value;

  const original = originals.find((oc) => oc.code === select.dataset.code);
  if (!original) return;

  const resetButton = row.querySelector(".reset-grade");
  if (original.grade === select.value) {
    row.style.backgroundColor = "";
    row.style.borderLeft = "";
    select.style.backgroundColor = "";
    select.style.fontWeight = "";
    resetButton?.remove();
    return;
  }

  row.style.backgroundColor = "#fff3cd";
  row.style.borderLeft = "3px solid #ffc107";
  select.style.backgroundColor = "#fff3cd";
  select.style.fontWeight = "bold";
  if (!resetButton) {
    row
      .querySelector("td:last-child .btn-group")
      ?.prepend(createResetButton(select.dataset.idx, original.grade));
  }
}

function createResetButton(
  idx: string | undefined,
  originalGrade: string | null,
): HTMLButtonElement {
  const button = document.createElement("button");
  button.className = "reset-grade btn btn-warning btn-sm";
  button.dataset.idx = idx;
  button.dataset.originalGrade = String(originalGrade);
  button.title = "Reset to original grade";
  button.innerHTML = '<span class="glyphicon glyphicon-refresh"></span>';
  return button;
}

function renderResult(whatIfCgpa: number, currentCgpa: number): void {
  const resultElement = document.getElementById("whatif-result");
  if (!resultElement) return;

  const delta = (whatIfCgpa - currentCgpa).toFixed(2);
  if (whatIfCgpa > currentCgpa) {
    resultElement.style.color = "#28a745";
    resultElement.innerHTML = `${whatIfCgpa.toFixed(2)} <span class="badge" style="background-color: #28a745; margin-left: 5px;">+${delta}</span>`;
  } else if (whatIfCgpa < currentCgpa) {
    resultElement.style.color = "#dc3545";
    resultElement.innerHTML = `${whatIfCgpa.toFixed(2)} <span class="badge" style="background-color: #dc3545; margin-left: 5px;">${delta}</span>`;
  } else {
    resultElement.style.color = "#4285f4";
    resultElement.innerHTML = whatIfCgpa.toFixed(2);
  }
}
