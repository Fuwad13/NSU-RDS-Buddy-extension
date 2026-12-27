import Chart from "chart.js/auto";
import { calculateSemesterTrend } from "../../core/gpa";
import {
  calculateCreditLoad,
  calculateFacultyStats,
  calculateGradeDistribution,
} from "../../core/stats";
import type { Course } from "../../core/types";
import {
  buildCreditsConfig,
  buildDistributionConfig,
  buildFacultyConfig,
  buildTrendConfig,
} from "./chart-configs";
import { renderHeatmap } from "./heatmap";
import {
  renderSidePanel,
  type ChartMode,
  type InsightsData,
} from "./side-panel";

export { createInsightsPanel } from "./panel";

const START_DELAY_MS = 1000;
const RETRY_DELAY_MS = 500;
const MIN_CHART_HEIGHT = 320;
const FACULTY_ROW_HEIGHT = 26;

const CHART_MODES: readonly string[] = [
  "both",
  "cgpa",
  "sgpa",
  "distribution",
  "credits",
  "heatmap",
  "faculty",
] satisfies ChartMode[];

const isChartMode = (value: string | undefined): value is ChartMode =>
  value !== undefined && CHART_MODES.includes(value);

export function mountInsights(originals: readonly Course[]): void {
  let mode: ChartMode = "both";
  let chart: { destroy(): void } | null = null;

  function render(data: InsightsData): void {
    const canvas = document.querySelector<HTMLCanvasElement>("#cgpa-chart");
    const heatmap = document.getElementById("grade-heatmap");
    const chartOuter = document.getElementById("cgpa-chart-outer");
    const chartWrapper = document.getElementById("cgpa-chart-wrapper");
    if (!canvas || !heatmap || !chartOuter || !chartWrapper) return;

    chart?.destroy();
    chart = null;

    if (mode === "heatmap") {
      chartOuter.style.display = "none";
      heatmap.style.display = "block";
      renderHeatmap(data.courses, heatmap);
      renderSidePanel(mode, data);
      return;
    }

    chartOuter.style.display = "";
    heatmap.style.display = "none";
    chartWrapper.style.height =
      mode === "faculty"
        ? `${Math.max(MIN_CHART_HEIGHT, data.faculty.length * FACULTY_ROW_HEIGHT)}px`
        : "100%";

    const emptyMessage = findEmptyMessage(mode, data);
    if (emptyMessage) {
      chartOuter.innerHTML = `<div class="alert alert-warning">${emptyMessage}</div>`;
      return;
    }

    chart = createChart(canvas, mode, data);
    renderSidePanel(mode, data);
  }

  function start(): void {
    const data: InsightsData = {
      courses: originals,
      trend: calculateSemesterTrend(originals),
      distribution: calculateGradeDistribution(originals),
      credits: calculateCreditLoad(originals),
      faculty: calculateFacultyStats(originals),
    };
    if (
      data.trend.semesters.length === 0 &&
      data.distribution.grades.length === 0 &&
      data.credits.semesters.length === 0 &&
      data.faculty.length === 0
    ) {
      const panel = document.getElementById("cgpa-chart-panel");
      if (panel) {
        panel.innerHTML =
          '<div class="alert alert-warning">No data available to display in the chart.</div>';
      }
      return;
    }
    render(data);

    const toggle = document.getElementById("chart-mode-toggle");
    toggle?.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLElement>("button[data-mode]");
      if (!button || !isChartMode(button.dataset.mode)) return;
      toggle
        .querySelectorAll("button")
        .forEach((b) => b.classList.remove("active"));
      button.classList.add("active");
      mode = button.dataset.mode;
      render(data);
    });
  }

  function attemptStart(attemptsLeft = 3): void {
    if (document.getElementById("cgpa-chart")) {
      start();
    } else if (attemptsLeft > 0) {
      setTimeout(() => attemptStart(attemptsLeft - 1), RETRY_DELAY_MS);
    } else {
      console.error("[NSU RDS Buddy] Failed to find chart container.");
    }
  }

  window.addEventListener("load", () => {
    setTimeout(() => attemptStart(), START_DELAY_MS);
  });
}

type CanvasMode = Exclude<ChartMode, "heatmap">;

function findEmptyMessage(mode: CanvasMode, data: InsightsData): string | null {
  switch (mode) {
    case "distribution":
      return data.distribution.grades.length === 0
        ? "No grade data available to display."
        : null;
    case "credits":
      return data.credits.semesters.length === 0
        ? "No credit data available to display."
        : null;
    case "faculty":
      return data.faculty.length === 0
        ? "No faculty data available to display."
        : null;
    default:
      return data.trend.semesters.length === 0
        ? "No semester data available to display in the chart."
        : null;
  }
}

function createChart(
  canvas: HTMLCanvasElement,
  mode: CanvasMode,
  data: InsightsData,
): { destroy(): void } {
  switch (mode) {
    case "distribution":
      return new Chart(canvas, buildDistributionConfig(data.distribution));
    case "credits":
      return new Chart(canvas, buildCreditsConfig(data.credits));
    case "faculty":
      return new Chart(canvas, buildFacultyConfig(data.faculty));
    default:
      return new Chart(canvas, buildTrendConfig(data.trend, mode));
  }
}
