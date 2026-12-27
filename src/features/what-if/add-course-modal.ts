import { GRADE_POINTS } from "../../core/grades";
import type { Course } from "../../core/types";

const COURSE_CODE_PATTERN = /^[A-Za-z0-9]+$/;

export function mountAddCourseModal(onAdd: (course: Course) => void): {
  open(): void;
} {
  const modal = createModal();
  document.body.appendChild(modal);

  const form = modal.querySelector<HTMLFormElement>("#add-course-form");
  const codeInput = modal.querySelector<HTMLInputElement>("#new-course-code");
  const titleInput = modal.querySelector<HTMLInputElement>("#new-course-title");
  const creditsInput = modal.querySelector<HTMLInputElement>(
    "#new-course-credits",
  );
  const gradeInput =
    modal.querySelector<HTMLSelectElement>("#new-course-grade");
  const errorElement = modal.querySelector<HTMLElement>(
    "#course-validation-error",
  );
  const cancelButton = modal.querySelector("#cancel-add-course");
  if (
    !form ||
    !codeInput ||
    !titleInput ||
    !creditsInput ||
    !gradeInput ||
    !errorElement ||
    !cancelButton
  ) {
    throw new Error("[NSU RDS Buddy] Add course modal is incomplete.");
  }

  const close = () => {
    modal.style.display = "none";
    errorElement.style.display = "none";
  };
  const showError = (message: string) => {
    errorElement.textContent = message;
    errorElement.style.display = "block";
  };

  cancelButton.addEventListener("click", close);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.style.display === "flex") close();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (
      !codeInput.value ||
      !titleInput.value ||
      !creditsInput.value ||
      !gradeInput.value
    ) {
      showError("Please fill in all required fields.");
      return;
    }
    if (!COURSE_CODE_PATTERN.test(codeInput.value)) {
      showError("Course code should only contain letters and digits.");
      return;
    }

    close();
    onAdd({
      code: codeInput.value.toUpperCase(),
      title: titleInput.value,
      credits: parseFloat(creditsInput.value),
      grade: gradeInput.value,
    });

    codeInput.value = "";
    titleInput.value = "";
    creditsInput.value = "3";
    gradeInput.value = "";
  });

  return {
    open() {
      modal.style.display = "flex";
      setTimeout(() => codeInput.focus(), 50);
    },
  };
}

function createModal(): HTMLElement {
  const modal = document.createElement("div");
  modal.id = "add-course-modal";
  modal.style.display = "none";
  modal.style.position = "fixed";
  modal.style.zIndex = "10000";
  modal.style.left = "0";
  modal.style.top = "0";
  modal.style.width = "100%";
  modal.style.height = "100%";
  modal.style.backgroundColor = "rgba(0,0,0,0.5)";
  modal.style.alignItems = "center";
  modal.style.justifyContent = "center";

  modal.innerHTML = `
      <div class="panel panel-primary" style="width: 400px; margin: 100px auto;">
        <div class="panel-heading">
          <h3 class="panel-title">Add New Course</h3>
        </div>
        <div class="panel-body">
          <form id="add-course-form">
            <div class="form-group">
              <label for="new-course-code">Course Code*</label>
              <input type="text" class="form-control" id="new-course-code" placeholder="e.g. CSE115" required>
            </div>
            <div class="form-group">
              <label for="new-course-title">Course Title*</label>
              <input type="text" class="form-control" id="new-course-title" placeholder="e.g. Programming Language-I" required>
            </div>
            <div class="form-group">
              <label for="new-course-credits">Credits*</label>
              <input type="number" class="form-control" id="new-course-credits" min="0" max="5" step="0.5" value="3" required>
            </div>
            <div class="form-group">
              <label for="new-course-grade">Grade*</label>
              <select class="form-control" id="new-course-grade" required>
                <option value="">Select Grade</option>
                ${Object.keys(GRADE_POINTS)
                  .map((g) => `<option value="${g}">${g}</option>`)
                  .join("")}
              </select>
            </div>
            <div class="alert alert-danger" id="course-validation-error" style="display: none;">
              Please fill in all required fields.
            </div>
            <div class="text-right">
              <button type="button" class="btn btn-danger" id="cancel-add-course">Cancel</button>
              <button type="submit" class="btn btn-primary" id="confirm-add-course">Add Course</button>
            </div>
          </form>
        </div>
      </div>
    `;
  return modal;
}
