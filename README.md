# NSU-RDS-Buddy-extension

A Chrome extension that enhances the North South University (NSU) RDS portal with additional features to help students manage their academic records, analyze performance trends, and plan for future semesters.

![NSU RDS Buddy Extension](public/icons/gpa128.png)

## Screenshots

### What-If CGPA Calculator

![What-If CGPA Calculator](images/what-if-calculator.png)
_The What-If Calculator allows you to simulate grade changes and immediately see the impact on your CGPA_

### Academic Performance Insights

![Academic Performance Insights](images/cgpa-chart.png)
_Multiple chart views — track CGPA progression, grade distribution, credit load, faculty stats, and more_

## Features

### 1. What-If CGPA Calculator

Calculate how future or hypothetical grades would impact your CGPA.

- Change grades for existing courses to see immediate CGPA impact
- Add new courses with hypothetical grades (modal supports `Esc` to close, click-outside to dismiss, auto-focus on first field)
- Reset individual courses to original grades, or remove them entirely with the trash button
- Color-coded delta badge shows improvement (green) or decline (red) at a glance
- Global "Reset to Original" button to revert all changes
- Supports the full NSU grade scale: `A`, `A-`, `B+`, `B`, `B-`, `C+`, `C`, `C-`, `D+`, `D`, `F`, plus `W`, `I`, and `X` (which don't contribute to CGPA)

### 2. Academic Performance Insights

A multi-tab analytics panel with seven different views of your academic data. The summary on the right updates with stats relevant to the active tab.

- **CGPA & Semester GPA** — line chart comparing cumulative GPA against per-semester GPA
- **CGPA** — focused view of CGPA progression with a filled area
- **Semester GPA** — focused view of per-semester GPA, including best and worst semesters
- **Grade Distribution** — doughnut chart showing the share of each grade you've earned, with hover tooltips for percentages
- **Credit Load** — bar chart of credits taken per semester (catches overload/underload patterns)
- **Grade Heatmap** — a transcript-at-a-glance grid: each row is a semester, each course is a colored tile labeled with code and grade
- **Faculty Grades** — horizontal bar chart of average GPA earned per faculty, sorted highest-first; tooltip lists every course you took with each faculty

## Installation

### From Chrome Web Store (Recommended)

1. Go to [Chrome Web Store](#) _(Link to be added when published)_
2. Click "Add to Chrome"
3. Follow the prompts to install

### Manual Installation (Developer Mode)

The repository folder can't be loaded directly; build the extension first. You need [Node.js](https://nodejs.org/) 22.18 or newer.

1. Download or clone this repository
2. In the repository folder, run `npm install && npm run build`
3. Open Chrome and go to `chrome://extensions/`
4. Enable "Developer mode" in the top right corner
5. Click "Load unpacked" and select the `.output/chrome-mv3` folder
6. The extension is now installed and will activate on the NSU RDS portal

## Usage

1. Log in to your NSU RDS account
2. Navigate to your grade history page
3. Scroll to the bottom of the page to see:
   - The What-If CGPA Calculator
   - Academic Performance Insights (multi-tab chart panel)

### Using the What-If Calculator

- Change grades using the dropdown menus to see immediate CGPA impact
- Click "+ Add New Course" to add a hypothetical course (the modal accepts `Esc` to close)
- Use the reset button (↻) next to modified courses to revert individual grade changes
- Use the trash button (🗑) to remove a course from the calculation
- Use the global "Reset to Original" button to clear all changes

### Using Academic Performance Insights

- Switch between tabs (CGPA & Semester GPA, CGPA, Semester GPA, Grade Distribution, Credit Load, Grade Heatmap, Faculty Grades) using the toggle in the panel header
- Hover over data points, bars, slices, or heatmap tiles for detailed information
- The summary panel on the right updates contextually to the active tab — showing things like best/worst semester, total credits, most common grade, top faculty, etc.

## Privacy

This extension:

- Operates entirely within your browser
- Does not collect or transmit any personal data
- Does not store your academic records on any external servers
- All what-if calculations are scoped to the current page session

## Development

### Technologies Used

- [TypeScript](https://www.typescriptlang.org/)
- [WXT](https://wxt.dev/) for building the extension
- [Chart.js](https://www.chartjs.org/) for data visualization
- [Vitest](https://vitest.dev/) for unit tests and [Playwright](https://playwright.dev/) for the parity test
- ESLint and Prettier

### Project Structure

```text
src/
  entrypoints/
    grades.content/   content script that runs on the RDS grade history page
    popup/            extension popup
  core/               grade, CGPA and semester calculations (no DOM)
  rds/                parser for the RDS page
  features/
    what-if/          What-If CGPA Calculator
    insights/         Academic Performance Insights charts
public/icons/         extension icons
tests/
  fixtures/           made-up RDS pages
  unit/               unit tests
  parity/             browser comparison with the original extension
wxt.config.ts         build configuration and manifest
```

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start a development browser that reloads on changes |
| `npm run build` | Build the extension into `.output/chrome-mv3` |
| `npm run zip` | Build and package the extension as a zip file |
| `npm run check` | Type-check, lint, check formatting, run unit tests and build |
| `npm run parity` | Compare the build with the original extension in a real browser |

### Parity Test

`npm run parity` loads the original JavaScript extension and the current build in Chromium, performs the same steps in both, and fails if the page, charts, console output, popup or manifest differ. It takes a few minutes and runs locally only.

Set it up once, in a Bash shell:

```bash
npx playwright install chromium
mkdir .baseline && git archive 35fcf14 | tar -x -C .baseline
```

To use a Chromium already on your machine, set `CHROMIUM_PATH`. Regular Google Chrome won't work, because it no longer loads unpacked extensions from the command line.

## Contributing

Contributions are welcome! If you'd like to improve the extension:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Author

- **Fuwad Hasan** - _Initial work_

## Acknowledgments

- TBA
