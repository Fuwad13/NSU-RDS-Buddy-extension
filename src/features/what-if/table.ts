import { GRADE_POINTS } from "../../core/grades";
import type { Course } from "../../core/types";

export function renderCourseTable(
  courses: readonly Course[],
  originals: readonly Course[],
  currentCgpa: string,
): void {
  const container = document.getElementById("course-inputs-container");
  const currentCgpaElement = document.getElementById("current-cgpa");
  if (!container || !currentCgpaElement) return;
  container.innerHTML = "";

  const table = document.createElement("table");
  table.className = "table table-striped table-hover";
  table.innerHTML = `
      <thead>
        <tr>
          <th>Semester</th>
          <th>Course Code</th>
          <th>Course Title</th>
          <th>Credits</th>
          <th>Grade</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody id="course-inputs"></tbody>
    `;
  container.appendChild(table);

  const tbody = table.querySelector("tbody");
  if (!tbody) return;
  let lastSemesterYear: string | null = null;

  courses.forEach((c, i) => {
    const row = document.createElement("tr");

    const originalCourse = originals.find((oc) => oc.code === c.code);
    const isOriginalCourse = originalCourse !== undefined;
    const isGradeChanged =
      originalCourse !== undefined && originalCourse.grade !== c.grade;

    if (isGradeChanged) {
      row.style.backgroundColor = "#fff3cd";
      row.style.borderLeft = "3px solid #ffc107";
    }

    const currentSemesterYear =
      c.semester && c.year ? `${c.semester} ${c.year}` : "";
    const showSemesterInfo =
      currentSemesterYear !== "" && currentSemesterYear !== lastSemesterYear;

    if (showSemesterInfo && lastSemesterYear !== null) {
      const dividerRow = document.createElement("tr");
      dividerRow.style.height = "5px";
      dividerRow.style.backgroundColor = "#f8f9fa";
      dividerRow.innerHTML =
        '<td colspan="6" style="padding: 2px; border-top: 2px solid #e9ecef;"></td>';
      tbody.appendChild(dividerRow);
    }

    row.innerHTML = `
        <td style="font-size: 12px; color: #666; ${
          showSemesterInfo ? "font-weight: bold;" : ""
        }">${showSemesterInfo ? currentSemesterYear : ""}</td>
        <td>${c.code || "New Course"}</td>
        <td>${c.title || "New Course Title"}</td>
        <td>
          <input type="number" data-idx="${i}" class="credit-input form-control"
                 value="${c.credits || 0}" min="0" max="5" step="0.5" style="width: 70px"
                 ${isOriginalCourse ? "disabled" : ""}>
        </td>
        <td>
          <select data-idx="${i}" data-code="${c.code}" class="grade-select form-control"
                  style="width: 70px; ${isGradeChanged ? "background-color: #fff3cd; font-weight: bold;" : ""}">
            <option value="">—</option>
            ${Object.keys(GRADE_POINTS)
              .map(
                (g) =>
                  `<option ${c.grade === g ? "selected" : ""}>${g}</option>`,
              )
              .join("")}
          </select>
        </td>
        <td>
          <div class="btn-group btn-group-sm">
            ${
              isGradeChanged
                ? `<button class="reset-grade btn btn-warning btn-sm" data-idx="${i}" data-original-grade="${originalCourse.grade}" title="Reset to original grade">
                    <span class="glyphicon glyphicon-refresh"></span>
                  </button>`
                : ""
            }
            <button class="remove-course btn btn-danger btn-sm" data-idx="${i}" title="Remove course">
              <span class="glyphicon glyphicon-trash"></span>
            </button>
          </div>
        </td>
      `;
    tbody.appendChild(row);

    if (showSemesterInfo) {
      lastSemesterYear = currentSemesterYear;
    }
  });

  currentCgpaElement.innerText = currentCgpa;
}
