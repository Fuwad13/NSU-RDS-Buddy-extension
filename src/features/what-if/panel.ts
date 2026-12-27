export function createWhatIfPanel(): HTMLElement {
  const row = document.createElement("div");
  row.className = "row";
  row.style.marginTop = "30px";
  row.style.marginBottom = "30px";
  row.style.borderTop = "2px solid #ddd";
  row.style.paddingTop = "20px";

  const panel = document.createElement("div");
  panel.id = "whatif-panel";
  panel.className = "col-md-12";
  panel.innerHTML = `
        <div class="panel panel-primary">
          <div class="panel-heading">
            <h3 class="panel-title">What-If CGPA Calculator</h3>
          </div>
          <div class="panel-body">
            <div class="row">
              <div class="col-md-8">
                <div id="course-inputs-container" style="max-height: 400px; overflow-y: auto; margin-bottom: 15px;"></div>
                <div class="btn-group">
                  <button id="add-course" class="btn btn-success">+ Add New Course</button>
                  <button id="reset-grades" class="btn btn-warning">↻ Reset to Original</button>
                </div>
              </div>
              <div class="col-md-4">
                <div class="well">
                  <p>Wondering how your grades will affect your CGPA? Use this tool to simulate different grades and see how they impact your overall GPA.
                  You can also add new courses with grades to see how much that grade affects your current CGPA</p>
                </div>
                <div class="well">
                  <h4>CGPA Calculation</h4>
                  <p>Current CGPA: <span id="current-cgpa" style="font-weight: bold;">—</span></p>
                  <p>What-If CGPA: <span id="whatif-result" style="font-weight: bold; color: #4285f4; font-size: 1.2em;">—</span></p>
                  <hr>
                  <p><small>Make changes to the grades of existing courses or add new courses to see how they affect your CGPA.</small></p>
                  <p><small>In real cases, you can't retake any courses that have grade B+ or above. I, W, X grades don't contribute to your cgpa calculation.</small></p>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

  row.appendChild(panel);
  return row;
}
