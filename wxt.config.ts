import { defineConfig } from "wxt";

export default defineConfig({
  srcDir: "src",
  imports: false,
  manifest: {
    name: "NSU RDS Buddy",
    description:
      "Calculate what-if CGPA and visualize your academic progression.",
    permissions: [],
    host_permissions: ["https://rds3.northsouth.edu/students/grade_history/*"],
    icons: {
      16: "icons/gpa16.png",
      48: "icons/gpa64.png",
      128: "icons/gpa128.png",
    },
    action: {
      default_icon: {
        16: "icons/gpa16.png",
        48: "icons/gpa64.png",
      },
    },
  },
});
