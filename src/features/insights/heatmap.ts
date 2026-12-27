import { GRADE_COLORS } from "../../core/grades";
import { fillMissingSemesters, sortSemesterKeys } from "../../core/semesters";
import type { Course } from "../../core/types";

const UNGRADED_COLOR = "#bdc3c7";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderCell(c: Course): string {
  const color = (c.grade && GRADE_COLORS[c.grade]) || UNGRADED_COLOR;
  const tip = `${c.code} - ${c.title} (${c.grade || "—"})`;
  return `<div title="${escapeHtml(tip)}" style="display:inline-flex;flex-direction:column;align-items:center;justify-content:center;background:${color};color:#fff;border-radius:6px;padding:6px 10px;margin:3px;font-size:11px;min-width:64px;font-weight:600;text-align:center;cursor:default;">
              <div style="font-size:11px;line-height:1.1;">${escapeHtml(c.code)}</div>
              <div style="font-size:14px;margin-top:2px;">${escapeHtml(c.grade || "—")}</div>
            </div>`;
}

export function renderHeatmap(
  courses: readonly Course[],
  container: HTMLElement,
): void {
  const groups: Record<string, Course[]> = {};
  fillMissingSemesters(courses).forEach((course) => {
    if (!course.semester || !course.year) return;
    (groups[`${course.semester} ${course.year}`] ??= []).push(course);
  });
  const semesters = sortSemesterKeys(Object.keys(groups));

  if (semesters.length === 0) {
    container.innerHTML =
      '<div class="alert alert-warning" style="margin: 10px;">No grade data to display.</div>';
    return;
  }

  const html = semesters
    .map((key) => {
      const cells = (groups[key] ?? []).map(renderCell).join("");

      return `<div style="display:flex;align-items:center;border-bottom:1px solid #eee;padding:8px 4px;">
          <div style="width:140px;flex-shrink:0;font-weight:600;color:#555;font-size:13px;">${escapeHtml(key)}</div>
          <div style="flex:1;display:flex;flex-wrap:wrap;">${cells}</div>
        </div>`;
    })
    .join("");

  container.innerHTML = `<div style="padding: 4px 8px;">${html}</div>`;
}
