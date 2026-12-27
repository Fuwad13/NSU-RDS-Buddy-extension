export function createInsightsPanel(): HTMLElement {
  const row = document.createElement("div");
  row.className = "row";
  row.style.marginTop = "30px";
  row.style.marginBottom = "30px";

  const panel = document.createElement("div");
  panel.id = "cgpa-chart-panel";
  panel.className = "col-md-12";
  panel.innerHTML = `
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

  row.appendChild(panel);
  return row;
}
