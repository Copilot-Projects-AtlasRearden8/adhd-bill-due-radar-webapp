# Project status

## Built

- Offline-first static bill and renewal calendar with month navigation, a selected-day agenda, and add, mark-done, undo, and remove actions.
- Urgency bands for overdue, due today, due within seven days, and later, using labels and distinct patterns in addition to color.
- Monthly and yearly items create their next due date when marked done.
- Local `localStorage` persistence with validated JSON backup import and export.
- MIT license, beginner-friendly README, and dependency-free Node.js tests.

## Run

Open `index.html` in a current browser. If local module loading is restricted, run `python3 -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000`. Run tests with `npm test` (Node.js 18+).

## Verification

- `npm test`: passed, 7 tests.
- `node --check` for app and test JavaScript: passed.
- Local HTTP smoke test for the HTML, app modules, and stylesheet: all returned HTTP 200.
- No production build step or external runtime dependency is used.

## Known gaps

- Data is stored only in the current browser profile and is not encrypted or synced; use exported backups for portability.
- Browser UI automation and assistive-technology testing were not run.
- Recurrence is advanced when an item is marked done; missed dates are not generated automatically.
