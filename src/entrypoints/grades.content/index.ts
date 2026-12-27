import { defineContentScript } from "wxt/utils/define-content-script";
import { runLegacy } from "../../legacy.js";

export default defineContentScript({
  matches: ["https://rds3.northsouth.edu/students/grade_history/*"],
  runAt: "document_idle",
  main() {
    runLegacy();
  },
});
