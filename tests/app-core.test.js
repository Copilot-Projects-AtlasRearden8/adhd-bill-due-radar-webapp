import test from "node:test";
import assert from "node:assert/strict";
import { createBackup, dateFromString, daysUntil, formatAmount, isValidDateString, localDateString, nextDueDate, parseBackup, urgencyFor, validateEntry } from "../app-core.js";

const entry = {
  id: "sample-1",
  title: "Power bill",
  kind: "bill",
  dueDate: "2026-11-25",
  amount: 48.5,
  recurrence: "monthly",
  done: false,
};

test("local date formatter uses local calendar parts", () => {
  assert.equal(localDateString(new Date(2026, 10, 25, 23)), "2026-11-25");
});

test("validates real ISO calendar dates, including leap day", () => {
  assert.equal(isValidDateString("2024-02-29"), true);
  assert.equal(isValidDateString("2025-02-29"), false);
  assert.equal(isValidDateString("2026-2-05"), false);
  assert.equal(dateFromString("2026-11-25").getDate(), 25);
});

test("computes date offsets without time-of-day drift", () => {
  assert.equal(daysUntil("2026-11-25", "2026-11-25"), 0);
  assert.equal(daysUntil("2026-11-26", "2026-11-25"), 1);
  assert.equal(daysUntil("2026-11-24", "2026-11-25"), -1);
});

test("repeating due dates advance and clamp at shorter month or leap year", () => {
  assert.equal(nextDueDate("2026-01-31", "monthly"), "2026-02-28");
  assert.equal(nextDueDate("2026-12-31", "monthly"), "2027-01-31");
  assert.equal(nextDueDate("2024-02-29", "yearly"), "2025-02-28");
  assert.equal(nextDueDate("2026-11-25", "none"), null);
});

test("urgency bands mark overdue, today, next week, and later distinctly", () => {
  assert.equal(urgencyFor("2026-11-24", "2026-11-25").band, "overdue");
  assert.equal(urgencyFor("2026-11-25", "2026-11-25").band, "today");
  assert.equal(urgencyFor("2026-12-02", "2026-11-25").band, "soon");
  assert.equal(urgencyFor("2026-12-03", "2026-11-25").band, "later");
  assert.equal(urgencyFor("2026-11-25", "2026-11-25").label, "Due today");
});

test("backup round-trip preserves entries and rejects malformed data", () => {
  assert.deepEqual(parseBackup(createBackup([entry])), [entry]);
  assert.throws(() => parseBackup("{"), /valid JSON/);
  assert.throws(() => parseBackup(JSON.stringify({ version: 2, entries: [] })), /not a valid Due Day/);
  assert.throws(() => parseBackup(JSON.stringify({ version: 1, entries: [{ ...entry, dueDate: "2026-02-30" }] })), /not a valid Due Day/);
  assert.throws(() => parseBackup(JSON.stringify({ version: 1, entries: [entry, entry] })), /duplicate entry IDs/);
});

test("entry validation and currency formatting reject invalid values", () => {
  assert.equal(validateEntry(entry), true);
  assert.equal(validateEntry({ ...entry, amount: -1 }), false);
  assert.equal(validateEntry({ ...entry, recurrence: "weekly" }), false);
  assert.equal(formatAmount(null), "");
  assert.match(formatAmount(10), /10\.00/);
});
