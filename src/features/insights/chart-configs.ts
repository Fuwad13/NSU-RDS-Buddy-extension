import type { ChartConfiguration } from "chart.js";
import type {
  CreditLoad,
  FacultyStat,
  GradeDistribution,
  SemesterTrend,
} from "../../core/types";

type TrendMode = "both" | "cgpa" | "sgpa";

const TREND_TITLES: Readonly<Record<TrendMode, string>> = {
  both: "CGPA & Semester GPA Progression",
  cgpa: "CGPA Progression by Semester",
  sgpa: "Semester GPA Progression",
};

function trendAxis(values: readonly number[]) {
  const minV = Math.min(...values);
  const maxV = Math.max(...values);
  const buffer = Math.max(0.2, (maxV - minV) * 0.15);
  const min = Math.max(0, Math.floor((minV - buffer) * 10) / 10);
  const max = Math.min(4.0, Math.ceil((maxV + buffer) * 10) / 10);
  const visibleRange = max - min;
  let stepSize = 0.5;
  if (visibleRange <= 0.5) stepSize = 0.1;
  else if (visibleRange <= 1) stepSize = 0.2;
  else if (visibleRange <= 2) stepSize = 0.25;
  return { min, max, stepSize };
}

export function buildTrendConfig(
  trend: SemesterTrend,
  mode: TrendMode,
): ChartConfiguration<"line"> {
  const visibleValues = [
    ...(mode !== "sgpa" ? trend.cgpaValues : []),
    ...(mode !== "cgpa" ? trend.semesterGPAs : []),
  ].filter((v) => v > 0);
  const { min, max, stepSize } = trendAxis(visibleValues);

  return {
    type: "line",
    data: {
      labels: trend.semesters,
      datasets: [
        {
          label: "CGPA",
          data: trend.cgpaValues,
          backgroundColor: "rgba(54, 162, 235, 0.2)",
          borderColor: "rgba(54, 162, 235, 1)",
          borderWidth: 2,
          pointBackgroundColor: "rgba(54, 162, 235, 1)",
          pointRadius: 5,
          tension: 0.1,
          fill: mode === "cgpa",
          hidden: mode === "sgpa",
        },
        {
          label: "Semester GPA",
          data: trend.semesterGPAs,
          backgroundColor: "rgba(40, 167, 69, 0.15)",
          borderColor: "rgba(40, 167, 69, 1)",
          borderWidth: 2,
          borderDash: [6, 4],
          pointBackgroundColor: "rgba(40, 167, 69, 1)",
          pointRadius: 4,
          tension: 0.1,
          fill: mode === "sgpa",
          hidden: mode === "cgpa",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      scales: {
        y: {
          beginAtZero: false,
          min,
          max,
          ticks: {
            callback: (v) => Number(v).toFixed(1),
            stepSize,
          },
          title: { display: true, text: "GPA" },
          grid: {
            color: (ctx) =>
              ctx.tick?.value === 4
                ? "rgba(0, 0, 0, 0.8)"
                : "rgba(0, 0, 0, 0.1)",
            lineWidth: (ctx) => (ctx.tick?.value === 4 ? 1.5 : 1),
          },
        },
        x: { title: { display: true, text: "Semester" } },
      },
      plugins: {
        tooltip: {
          callbacks: {
            title: ([item]) =>
              (item && trend.semesters[item.dataIndex]) || "Unknown Semester",
            afterTitle: ([item]) => {
              if (!item) return "";
              const idx = item.dataIndex;
              return `Semester GPA: ${trend.semesterGPAs[idx]}, Courses: ${trend.courseCounts[idx]}, Semester Credits: ${trend.semesterCredits[idx]}, Total Credits: ${trend.totalCredits[idx]}`;
            },
            label: (ctx) => {
              let label = ctx.dataset.label || "";
              if (label) label += ": ";
              if (ctx.parsed.y !== null) label += ctx.parsed.y.toFixed(2);
              return label;
            },
          },
        },
        legend: { position: "top" },
        title: { display: true, text: TREND_TITLES[mode] },
      },
    },
  };
}

export function buildDistributionConfig(
  data: GradeDistribution,
): ChartConfiguration<"doughnut"> {
  const total = data.data.reduce((a, b) => a + b, 0);
  return {
    type: "doughnut",
    data: {
      labels: data.grades,
      datasets: [
        {
          data: data.data,
          backgroundColor: data.colors,
          borderColor: "#ffffff",
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "right",
          labels: { boxWidth: 14, padding: 10 },
        },
        title: { display: true, text: "Grade Distribution" },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const value = ctx.parsed;
              const pct =
                total > 0 ? ((value / total) * 100).toFixed(1) : "0.0";
              return `${ctx.label}: ${value} course${value !== 1 ? "s" : ""} (${pct}%)`;
            },
          },
        },
      },
    },
  };
}

export function buildCreditsConfig(
  data: CreditLoad,
): ChartConfiguration<"bar"> {
  return {
    type: "bar",
    data: {
      labels: data.semesters,
      datasets: [
        {
          label: "Credits",
          data: data.credits,
          backgroundColor: "rgba(54, 162, 235, 0.7)",
          borderColor: "rgba(54, 162, 235, 1)",
          borderWidth: 1,
          borderRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          title: { display: true, text: "Credits" },
          ticks: { stepSize: 3 },
        },
        x: { title: { display: true, text: "Semester" } },
      },
      plugins: {
        legend: { display: false },
        title: { display: true, text: "Credit Load per Semester" },
        tooltip: {
          callbacks: {
            label: (ctx) =>
              `${ctx.parsed.y} credit${ctx.parsed.y !== 1 ? "s" : ""}`,
          },
        },
      },
    },
  };
}

function facultyBarColor(avg: number): string {
  if (avg >= 3.7) return "rgba(40, 167, 69, 0.75)";
  if (avg >= 3.0) return "rgba(54, 162, 235, 0.75)";
  if (avg >= 2.0) return "rgba(255, 193, 7, 0.75)";
  return "rgba(220, 53, 69, 0.75)";
}

export function buildFacultyConfig(
  data: FacultyStat[],
): ChartConfiguration<"bar"> {
  return {
    type: "bar",
    data: {
      labels: data.map((d) => d.name),
      datasets: [
        {
          label: "Average GPA",
          data: data.map((d) => d.avg),
          backgroundColor: data.map((d) => facultyBarColor(d.avg)),
          borderWidth: 0,
          borderRadius: 4,
        },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          beginAtZero: true,
          max: 4.0,
          title: { display: true, text: "Average GPA" },
          ticks: { stepSize: 0.5 },
        },
        y: {
          ticks: { autoSkip: false, font: { size: 11 } },
        },
      },
      plugins: {
        legend: { display: false },
        title: { display: true, text: "Average Grade per Faculty" },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const item = data[ctx.dataIndex];
              if (!item) return "";
              return [
                `Average GPA: ${item.avg.toFixed(2)}`,
                `Courses: ${item.count}`,
                ...item.courses.map((c) => `  • ${c}`),
              ];
            },
          },
        },
      },
    },
  };
}
