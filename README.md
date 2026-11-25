# Due Day

Due Day is a small, offline-friendly bill and renewal calendar. Add a name, due date, optional amount, and repeat interval; use the month calendar to see dates and mark items done when you’re finished. Completing a monthly or yearly item adds its next due date. Urgency is shown with words and distinct visual patterns as well as color, so the calendar doesn’t rely on color alone.

## Run it

No install or build step is needed. Open `index.html` in a current desktop or mobile browser. If your browser restricts JavaScript modules when opening a local file, serve this folder from a local-only web server instead:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8000`. The app itself makes no network requests; the optional font styling falls back to system fonts when offline.

## Your data

Entries are kept in this browser’s `localStorage`; they are not sent to a server. Use **Export backup** to download a JSON copy or **Import backup** to replace the current calendar from a valid Due Day backup. Keep exported files somewhere private if they contain information you’d rather not share. Clearing browser storage removes the saved calendar.

## Checks

Run the unit tests with Node.js 18 or newer:

```sh
npm test
```

Tests cover date handling, urgency bands, entry validation, and JSON backup import/export.

## License and credit

Released under the MIT License. Copyright (c) 2026 Asdale Dynamics, LLC.
