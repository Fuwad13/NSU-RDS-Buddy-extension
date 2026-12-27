import { defineContentScript } from "wxt/utils/define-content-script";
import { createInsightsPanel, mountInsights } from "../../features/insights";
import { createWhatIfPanel, mountWhatIf } from "../../features/what-if";
import { parseSemesterCourses } from "../../rds/parser";

export default defineContentScript({
  matches: ["https://rds3.northsouth.edu/students/grade_history/*"],
  runAt: "document_idle",
  main() {
    if (document.getElementById("whatif-panel")) return;

    const root = document.querySelector(".hist-grades");
    if (!root) {
      console.warn("[NSU RDS Buddy] .hist-grades container not found.");
      return;
    }

    const courses = parseSemesterCourses(root);
    if (courses.length === 0) {
      console.warn(
        "[NSU RDS Buddy] No semester courses parsed; nothing to render.",
      );
      return;
    }

    const container =
      root.closest(".container-fluid") ??
      root.closest(".container") ??
      root.parentElement;
    if (!container) return;

    const whatIfPanel = createWhatIfPanel();
    container.appendChild(whatIfPanel);
    whatIfPanel.after(createInsightsPanel());

    mountWhatIf(courses);
    mountInsights(courses);
  },
});
