import Chart from "chart.js/auto";
import { calculateSemesterTrend } from "./core/gpa";
import { GRADE_COLORS } from "./core/grades";
import { fillMissingSemesters, sortSemesterKeys } from "./core/semesters";
import {
  calculateCreditLoad,
  calculateFacultyStats,
  calculateGradeDistribution,
} from "./core/stats";

export function insertChartPanel(afterContainer) {
    const chartContainer = document.createElement("div");
    chartContainer.className = "row";
    chartContainer.style.marginTop = "30px";
    chartContainer.style.marginBottom = "30px";

    const chartPanel = document.createElement("div");
    chartPanel.id = "cgpa-chart-panel";
    chartPanel.className = "col-md-12";

    chartPanel.innerHTML = `
      <div class="panel panel-primary">
        <div class="panel-heading" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
          <h3 class="panel-title">Academic Performance Insights</h3>
          <div id="chart-mode-toggle" role="group" aria-label="Chart mode" style="display: flex; flex-wrap: wrap; gap: 4px;">
            <button type="button" class="btn btn-sm btn-default active" data-mode="both">CGPA &amp; Semester GPA</button>
            <button type="button" class="btn btn-sm btn-default" data-mode="cgpa">CGPA</button>
            <button type="button" class="btn btn-sm btn-default" data-mode="sgpa">Semester GPA</button>
            <button type="button" class="btn btn-sm btn-default" data-mode="distribution">Grade Distribution</button>
            <button type="button" class="btn btn-sm btn-default" data-mode="credits">Credit Load</button>
            <button type="button" class="btn btn-sm btn-default" data-mode="heatmap">Grade Heatmap</button>
            <button type="button" class="btn btn-sm btn-default" data-mode="faculty">Faculty Grades</button>
          </div>
        </div>
        <div class="panel-body">
          <div class="row">
            <div class="col-md-9">
              <div id="cgpa-chart-outer" style="position: relative; height: 320px; overflow-y: auto;">
                <div id="cgpa-chart-wrapper" style="position: relative; height: 100%; min-height: 320px;">
                  <canvas id="cgpa-chart"></canvas>
                </div>
              </div>
              <div id="grade-heatmap" style="display: none; max-height: 420px; overflow-y: auto;"></div>
            </div>
            <div class="col-md-3">
              <div class="well" id="chart-side-panel">
                <h4>CGPA Trends</h4>
                <p>This chart shows how your CGPA has progressed over different semesters.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    chartContainer.appendChild(chartPanel);

    if (afterContainer && afterContainer.parentElement) {
      afterContainer.parentElement.insertBefore(chartContainer, afterContainer.nextSibling);
    } else {
      document.body.appendChild(chartContainer);
    }
  }


export function runLegacyCharts(originalCourses) {
  // ===== Chart =====
  let chartInstance = null;
  let chartMode = "both";
  let chartData = null;
  let gradeDistData = null;
  let creditsData = null;
  let facultyData = null;

  const CHART_TITLES = {
    both: "CGPA & Semester GPA Progression",
    cgpa: "CGPA Progression by Semester",
    sgpa: "Semester GPA Progression",
    distribution: "Grade Distribution",
    credits: "Credit Load per Semester",
    heatmap: "Grade Heatmap",
    faculty: "Average Grade per Faculty",
  };

  function buildChartConfig(data) {
    const cgpaDataset = {
      label: "CGPA",
      data: data.cgpaValues,
      backgroundColor: "rgba(54, 162, 235, 0.2)",
      borderColor: "rgba(54, 162, 235, 1)",
      borderWidth: 2,
      pointBackgroundColor: "rgba(54, 162, 235, 1)",
      pointRadius: 5,
      tension: 0.1,
      fill: chartMode === "cgpa",
      hidden: chartMode === "sgpa",
    };

    const sgpaDataset = {
      label: "Semester GPA",
      data: data.semesterGPAs,
      backgroundColor: "rgba(40, 167, 69, 0.15)",
      borderColor: "rgba(40, 167, 69, 1)",
      borderWidth: 2,
      borderDash: [6, 4],
      pointBackgroundColor: "rgba(40, 167, 69, 1)",
      pointRadius: 4,
      tension: 0.1,
      fill: chartMode === "sgpa",
      hidden: chartMode === "cgpa",
    };

    const visibleValues = []
      .concat(chartMode !== "sgpa" ? data.cgpaValues : [])
      .concat(chartMode !== "cgpa" ? data.semesterGPAs : [])
      .filter((v) => v > 0);
    const minV = Math.min(...visibleValues);
    const maxV = Math.max(...visibleValues);
    const range = maxV - minV;
    const buffer = Math.max(0.2, range * 0.15);
    const yMin = Math.max(0, Math.floor((minV - buffer) * 10) / 10);
    const yMax = Math.min(4.0, Math.ceil((maxV + buffer) * 10) / 10);
    const visibleRange = yMax - yMin;
    let stepSize = 0.5;
    if (visibleRange <= 0.5) stepSize = 0.1;
    else if (visibleRange <= 1) stepSize = 0.2;
    else if (visibleRange <= 2) stepSize = 0.25;

    return {
      type: "line",
      data: {
        labels: data.semesters,
        datasets: [cgpaDataset, sgpaDataset],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        scales: {
          y: {
            beginAtZero: false,
            min: yMin,
            max: yMax,
            ticks: {
              callback: (v) => v.toFixed(1),
              stepSize: stepSize,
            },
            title: { display: true, text: "GPA" },
            grid: {
              color: (ctx) =>
                ctx.tick && ctx.tick.value === 4
                  ? "rgba(0, 0, 0, 0.8)"
                  : "rgba(0, 0, 0, 0.1)",
              lineWidth: (ctx) =>
                ctx.tick && ctx.tick.value === 4 ? 1.5 : 1,
            },
          },
          x: { title: { display: true, text: "Semester" } },
        },
        plugins: {
          tooltip: {
            callbacks: {
              title: (ctxs) =>
                data.semesters[ctxs[0].dataIndex] || "Unknown Semester",
              afterTitle: (ctxs) => {
                const idx = ctxs[0].dataIndex;
                return `Semester GPA: ${data.semesterGPAs[idx]}, Courses: ${data.courseCounts[idx]}, Semester Credits: ${data.semesterCredits[idx]}, Total Credits: ${data.totalCredits[idx]}`;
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
          title: { display: true, text: CHART_TITLES[chartMode] || "CGPA Progression by Semester" },
        },
      },
    };
  }

  function buildPieChartConfig(distData) {
    const total = distData.data.reduce((a, b) => a + b, 0);
    return {
      type: "doughnut",
      data: {
        labels: distData.grades,
        datasets: [
          {
            data: distData.data,
            backgroundColor: distData.colors,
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
          title: { display: true, text: CHART_TITLES.distribution },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const value = ctx.parsed;
                const pct = total > 0 ? ((value / total) * 100).toFixed(1) : "0.0";
                return `${ctx.label}: ${value} course${value !== 1 ? "s" : ""} (${pct}%)`;
              },
            },
          },
        },
      },
    };
  }

  function buildCreditsBarConfig(data) {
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
          title: { display: true, text: CHART_TITLES.credits },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.parsed.y} credit${ctx.parsed.y !== 1 ? "s" : ""}`,
            },
          },
        },
      },
    };
  }

  function buildFacultyBarConfig(data) {
    const colorFor = (avg) => {
      if (avg >= 3.7) return "rgba(40, 167, 69, 0.75)";
      if (avg >= 3.0) return "rgba(54, 162, 235, 0.75)";
      if (avg >= 2.0) return "rgba(255, 193, 7, 0.75)";
      return "rgba(220, 53, 69, 0.75)";
    };
    return {
      type: "bar",
      data: {
        labels: data.map((d) => d.name),
        datasets: [
          {
            label: "Average GPA",
            data: data.map((d) => d.avg),
            backgroundColor: data.map((d) => colorFor(d.avg)),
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
          title: { display: true, text: CHART_TITLES.faculty },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const item = data[ctx.dataIndex];
                return [
                  `Average GPA: ${item.avg.toFixed(2)}`,
                  `Courses: ${item.count}`,
                ].concat(item.courses.map((c) => `  • ${c}`));
              },
            },
          },
        },
      },
    };
  }

  function renderHeatmap(courses, container) {
    const filled = fillMissingSemesters(courses);
    const groups = {};
    filled.forEach((c) => {
      if (!c.semester || !c.year) return;
      const key = `${c.semester} ${c.year}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(c);
    });
    const semesters = sortSemesterKeys(Object.keys(groups));

    if (semesters.length === 0) {
      container.innerHTML = '<div class="alert alert-warning" style="margin: 10px;">No grade data to display.</div>';
      return;
    }

    const escapeHtml = (s) =>
      String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const html = semesters
      .map((key) => {
        const cells = groups[key]
          .map((c) => {
            const color = GRADE_COLORS[c.grade] || "#bdc3c7";
            const tip = `${c.code} - ${c.title} (${c.grade || "—"})`;
            return `<div title="${escapeHtml(tip)}" style="display:inline-flex;flex-direction:column;align-items:center;justify-content:center;background:${color};color:#fff;border-radius:6px;padding:6px 10px;margin:3px;font-size:11px;min-width:64px;font-weight:600;text-align:center;cursor:default;">
              <div style="font-size:11px;line-height:1.1;">${escapeHtml(c.code)}</div>
              <div style="font-size:14px;margin-top:2px;">${escapeHtml(c.grade || "—")}</div>
            </div>`;
          })
          .join("");

        return `<div style="display:flex;align-items:center;border-bottom:1px solid #eee;padding:8px 4px;">
          <div style="width:140px;flex-shrink:0;font-weight:600;color:#555;font-size:13px;">${escapeHtml(key)}</div>
          <div style="flex:1;display:flex;flex-wrap:wrap;">${cells}</div>
        </div>`;
      })
      .join("");

    container.innerHTML = `<div style="padding: 4px 8px;">${html}</div>`;
  }

  function renderCGPAChart() {
    const ctx = document.getElementById("cgpa-chart");
    const heatmapDiv = document.getElementById("grade-heatmap");
    const chartOuter = document.getElementById("cgpa-chart-outer");
    const chartWrapper = document.getElementById("cgpa-chart-wrapper");
    if (!ctx || !heatmapDiv || !chartOuter || !chartWrapper) return;

    if (typeof Chart === "undefined") {
      const panel = document.getElementById("cgpa-chart-panel");
      if (panel) panel.innerHTML =
        '<div class="alert alert-danger">Chart.js library not available. Please refresh the page.</div>';
      return;
    }

    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }

    // Heatmap mode: hide canvas wrapper, show heatmap div
    if (chartMode === "heatmap") {
      chartOuter.style.display = "none";
      heatmapDiv.style.display = "block";
      renderHeatmap(originalCourses, heatmapDiv);
      updateSidePanel(chartMode);
      return;
    }

    chartOuter.style.display = "";
    heatmapDiv.style.display = "none";

    // Faculty mode needs taller canvas to fit all bars
    if (chartMode === "faculty") {
      const rows = (facultyData && facultyData.length) || 0;
      chartWrapper.style.height = Math.max(320, rows * 26) + "px";
    } else {
      chartWrapper.style.height = "100%";
    }

    let config;
    if (chartMode === "distribution") {
      if (!gradeDistData || gradeDistData.grades.length === 0) {
        chartOuter.innerHTML = '<div class="alert alert-warning">No grade data available to display.</div>';
        return;
      }
      config = buildPieChartConfig(gradeDistData);
    } else if (chartMode === "credits") {
      if (!creditsData || creditsData.semesters.length === 0) {
        chartOuter.innerHTML = '<div class="alert alert-warning">No credit data available to display.</div>';
        return;
      }
      config = buildCreditsBarConfig(creditsData);
    } else if (chartMode === "faculty") {
      if (!facultyData || facultyData.length === 0) {
        chartOuter.innerHTML = '<div class="alert alert-warning">No faculty data available to display.</div>';
        return;
      }
      config = buildFacultyBarConfig(facultyData);
    } else {
      if (!chartData || chartData.semesters.length === 0) {
        chartOuter.innerHTML = '<div class="alert alert-warning">No semester data available to display in the chart.</div>';
        return;
      }
      config = buildChartConfig(chartData);
    }

    chartInstance = new Chart(ctx, config);
    updateSidePanel(chartMode);
  }

  function fmt(n, digits = 2) {
    return Number.isFinite(n) ? n.toFixed(digits) : "—";
  }

  function updateSidePanel(mode) {
    const panel = document.getElementById("chart-side-panel");
    if (!panel) return;

    let html = "";

    if (mode === "both" || mode === "cgpa") {
      const cgpas = (chartData && chartData.cgpaValues) ? chartData.cgpaValues.filter((v) => v > 0) : [];
      const highest = cgpas.length ? fmt(Math.max(...cgpas)) : "—";
      const lowest = cgpas.length ? fmt(Math.min(...cgpas)) : "—";
      const avg = cgpas.length ? fmt(cgpas.reduce((a, b) => a + b, 0) / cgpas.length) : "—";
      html = `
        <h4>CGPA Trends</h4>
        <p>Track how your CGPA has progressed over time.</p>
        <p><small>Hover over each point to see details.</small></p>
        <div style="margin-top: 15px;">
          <p>Highest CGPA: <strong>${highest}</strong></p>
          <p>Lowest CGPA: <strong>${lowest}</strong></p>
          <p>Average CGPA: <strong>${avg}</strong></p>
        </div>
      `;
    } else if (mode === "sgpa") {
      const valid = chartData
        ? chartData.semesterGPAs
            .map((v, i) => ({ v, key: chartData.semesters[i] }))
            .filter((x) => x.v > 0)
        : [];
      let bestKey = "—", worstKey = "—", best = "—", worst = "—", avg = "—";
      if (valid.length) {
        const bestEntry = valid.reduce((a, b) => (b.v > a.v ? b : a));
        const worstEntry = valid.reduce((a, b) => (b.v < a.v ? b : a));
        best = fmt(bestEntry.v); bestKey = bestEntry.key;
        worst = fmt(worstEntry.v); worstKey = worstEntry.key;
        avg = fmt(valid.reduce((s, x) => s + x.v, 0) / valid.length);
      }
      html = `
        <h4>Semester GPA Trends</h4>
        <p>Per-semester GPA highs and lows.</p>
        <p><small>Hover over each point to see details.</small></p>
        <div style="margin-top: 15px;">
          <p>Best: <strong>${best}</strong> ${best !== "—" ? `<small>(${bestKey})</small>` : ""}</p>
          <p>Worst: <strong>${worst}</strong> ${worst !== "—" ? `<small>(${worstKey})</small>` : ""}</p>
          <p>Average: <strong>${avg}</strong></p>
        </div>
      `;
    } else if (mode === "distribution") {
      const counts = (gradeDistData && gradeDistData.data) || [];
      const total = counts.reduce((a, b) => a + b, 0);
      let mostCommon = "—", mostCommonCount = 0;
      if (gradeDistData) {
        gradeDistData.data.forEach((cnt, i) => {
          if (cnt > mostCommonCount) {
            mostCommonCount = cnt;
            mostCommon = gradeDistData.grades[i];
          }
        });
      }
      const distinct = (gradeDistData && gradeDistData.grades.length) || 0;
      html = `
        <h4>Grade Breakdown</h4>
        <p>Your overall grade distribution.</p>
        <p><small>Hover over each slice for details.</small></p>
        <div style="margin-top: 15px;">
          <p>Total courses: <strong>${total}</strong></p>
          <p>Most common: <strong>${mostCommon}</strong>${mostCommonCount > 0 ? ` <small>(${mostCommonCount} course${mostCommonCount !== 1 ? "s" : ""})</small>` : ""}</p>
          <p>Distinct grades: <strong>${distinct}</strong></p>
        </div>
      `;
    } else if (mode === "credits") {
      let totalCr = 0, avgCr = "—", maxCr = "—", minCr = "—", maxKey = "", minKey = "";
      if (creditsData && creditsData.semesters.length) {
        totalCr = creditsData.credits.reduce((a, b) => a + b, 0);
        avgCr = fmt(totalCr / creditsData.semesters.length, 1);
        let maxIdx = 0, minIdx = 0;
        creditsData.credits.forEach((v, i) => {
          if (v > creditsData.credits[maxIdx]) maxIdx = i;
          if (v < creditsData.credits[minIdx]) minIdx = i;
        });
        maxCr = fmt(creditsData.credits[maxIdx], 1);
        maxKey = creditsData.semesters[maxIdx];
        minCr = fmt(creditsData.credits[minIdx], 1);
        minKey = creditsData.semesters[minIdx];
      }
      html = `
        <h4>Credit Summary</h4>
        <p>Credit load across semesters.</p>
        <p><small>Hover over bars for details.</small></p>
        <div style="margin-top: 15px;">
          <p>Total credits: <strong>${fmt(totalCr, 1)}</strong></p>
          <p>Avg per semester: <strong>${avgCr}</strong></p>
          <p>Heaviest: <strong>${maxCr}</strong> ${maxKey ? `<small>(${maxKey})</small>` : ""}</p>
          <p>Lightest: <strong>${minCr}</strong> ${minKey ? `<small>(${minKey})</small>` : ""}</p>
        </div>
      `;
    } else if (mode === "heatmap") {
      const filled = fillMissingSemesters(originalCourses);
      const semKeys = new Set();
      let totalCourses = 0, totalCr = 0;
      filled.forEach((c) => {
        if (!c.semester || !c.year) return;
        semKeys.add(`${c.semester} ${c.year}`);
        totalCourses += 1;
        totalCr += c.credits || 0;
      });
      html = `
        <h4>Heatmap Overview</h4>
        <p>Your transcript at a glance, colored by grade.</p>
        <p><small>Hover over a tile for course details.</small></p>
        <div style="margin-top: 15px;">
          <p>Semesters: <strong>${semKeys.size}</strong></p>
          <p>Courses: <strong>${totalCourses}</strong></p>
          <p>Total credits: <strong>${fmt(totalCr, 1)}</strong></p>
        </div>
      `;
    } else if (mode === "faculty") {
      let count = 0, top = "—", topAvg = "—", overall = "—";
      if (facultyData && facultyData.length) {
        count = facultyData.length;
        top = facultyData[0].name;
        topAvg = fmt(facultyData[0].avg);
        overall = fmt(facultyData.reduce((s, f) => s + f.avg, 0) / facultyData.length);
      }
      html = `
        <h4>Faculty Insights</h4>
        <p>Average grade earned per faculty.</p>
        <p><small>Hover over bars for the course list.</small></p>
        <div style="margin-top: 15px;">
          <p>Faculty taken: <strong>${count}</strong></p>
          <p>Top: <strong>${topAvg}</strong> ${top !== "—" ? `<small>(${top})</small>` : ""}</p>
          <p>Avg across faculty: <strong>${overall}</strong></p>
        </div>
      `;
    }

    panel.innerHTML = html;
  }

  function initializeChart() {
    chartData = calculateSemesterTrend(originalCourses);
    gradeDistData = calculateGradeDistribution(originalCourses);
    creditsData = calculateCreditLoad(originalCourses);
    facultyData = calculateFacultyStats(originalCourses);
    if (
      chartData.semesters.length === 0 &&
      gradeDistData.grades.length === 0 &&
      creditsData.semesters.length === 0 &&
      facultyData.length === 0
    ) {
      const panel = document.getElementById("cgpa-chart-panel");
      if (panel) panel.innerHTML =
        '<div class="alert alert-warning">No data available to display in the chart.</div>';
      return;
    }
    renderCGPAChart();

    // Mode toggle
    const toggle = document.getElementById("chart-mode-toggle");
    if (toggle) {
      toggle.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-mode]");
        if (!btn) return;
        toggle.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        chartMode = btn.dataset.mode;
        renderCGPAChart();
      });
    }
  }

  function attemptChartInitialization(attemptsLeft = 3) {
    if (document.getElementById("cgpa-chart")) {
      initializeChart();
    } else if (attemptsLeft > 0) {
      setTimeout(() => attemptChartInitialization(attemptsLeft - 1), 500);
    } else {
      console.error("[NSU RDS Buddy] Failed to find chart container.");
    }
  }

  window.addEventListener("load", function () {
    setTimeout(() => attemptChartInitialization(), 1000);
  });
}
