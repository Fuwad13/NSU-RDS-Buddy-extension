# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

NSU RDS Buddy is a Chrome extension (Manifest V3, built with WXT) that adds a What-If CGPA calculator and grade charts to the North South University RDS grade history page. It runs entirely in the page: no permissions, no backend, no storage.

## Commands

```bash
npm install          # also runs `wxt prepare`, which generates .wxt/tsconfig.json; type-checking fails without it
npm run dev          # development browser with reload
npm run build        # output in .output/chrome-mv3; load that folder unpacked, not the repo root
npm run check        # typecheck, lint, format check, unit tests, build; this is what CI runs
npm run format       # Prettier (Markdown is ignored)
npm run parity       # browser comparison with the original extension; local only, takes 2-3 minutes

npx vitest run tests/unit/core.test.ts                      # one test file
npx vitest run tests/unit/core.test.ts -t "semester rank"   # one test by name
```

Node 22.18 or newer is required, because the parity test runs `.ts` files directly.

## Architecture

`src/entrypoints/grades.content/index.ts` drives everything: it finds `.hist-grades`, parses it into `Course[]`, inserts the calculator row and then the chart row, and mounts both features with that same array.

Dependencies go one way:

- `src/core`: pure calculations, no DOM. Imports nothing outside `core`.
- `src/rds/parser.ts`: the only file that knows the RDS page's markup. Imports only `core`.
- `src/features/what-if` and `src/features/insights`: the UI. They never import each other. Each has a `create…Panel()` that builds markup and a `mount…()` that owns all state in its closure; there is no module-level state.

Things that are easy to get wrong:

- The charts always show the original grades. What-if edits change only the calculator's own clone of the courses.
- `gradePoint()` returns `0` for F and `null` for W, I, X, missing and unknown grades, so compare with `null` and never test for truthiness. To tell W/I/X from unknown grades, check `GRADE_POINTS[grade] !== undefined`.
- The key order of `GRADE_POINTS` is the order of the grade dropdowns.
- RDS leaves semester and year blank on repeated rows. `fillMissingSemesters` must run before `sortCourses`.
- `mountInsights` waits for the window `load` event, so the content script's `main()` must stay synchronous up to that call or it can miss the event.
- Panels use inline styles because the portal's own stylesheet could override CSS rules.

## Parity test

`tests/parity/run.ts` runs the original JavaScript extension (commit `35fcf14`) and the current build through the same steps on made-up pages from `tests/fixtures/rds-page.ts`. It compares HTML, form values, focus, chart pixels, console output, popup and manifest. One-time setup, in Bash:

```bash
npx playwright install chromium
mkdir .baseline && git archive 35fcf14 | tar -x -C .baseline
```

- Run it after any refactor; expect `98/98 snapshots identical`. HTML is compared exactly, so whitespace inside template strings counts.
- A deliberate behaviour change will make it fail. Check that only the snapshots you meant to change are listed.

## Known bugs

These come from the original extension and were kept on purpose during the TypeScript migration. Don't fix them as a side effect of other work.

1. Rows are matched to originals by course code, so a retaken course is marked as changed on load and resets to the first attempt's grade.
2. An empty chart tab replaces the canvas, and every other canvas tab then stops working.
3. After any edit, a course with no grade is marked as changed, and its reset button carries the string `"null"`.
4. A newly added course whose code already exists has its credits locked.
5. The result shows `NaN` after an edit when no course has a countable grade, including when every course is removed.
6. Semesters with a 0.00 GPA are left out of the summary panel and the axis range.
7. Course code and title in the calculator table, and the faculty name in the charts side panel, are inserted as unescaped HTML.
8. Charts start one second after the window `load` event.
9. The popup loads Font Awesome from cdnjs.

## Conventions

- No `any`, `@ts-ignore` or non-null `!` in `src/`, no UI framework, and no code comments unless truly necessary.
- Keep `chart.js` at exactly `4.4.1` (parity compares chart pixels) and `typescript` at `6.0.3` (typescript-eslint 8.77 does not support 7.x).
- The version is in both `package.json` and `src/entrypoints/popup/index.html`; change them together.
- Don't move or rename `Privacy Policy.md`; the Chrome Web Store listing links to it on GitHub.
- No `Co-Authored-By` trailer in commit messages and no "Generated with Claude Code" line in PR descriptions.
