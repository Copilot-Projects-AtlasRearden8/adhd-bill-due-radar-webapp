export const DATA_VERSION = 1;
export const STORAGE_KEY = "due-day-calendar-v1";

const RECURRENCES = new Set(["none", "monthly", "yearly"]);
const KINDS = new Set(["bill", "renewal"]);

export function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function dateFromString(value) {
  if (!isValidDateString(value)) throw new TypeError("Expected a valid YYYY-MM-DD date.");
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export function isValidDateString(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function daysUntil(dueDate, today = localDateString()) {
  const due = dateFromString(dueDate);
  const current = dateFromString(today);
  return Math.round((due - current) / 86400000);
}

export function nextDueDate(dueDate, recurrence) {
  if (recurrence !== "monthly" && recurrence !== "yearly") return null;
  const current = dateFromString(dueDate);
  const year = recurrence === "yearly" ? current.getFullYear() + 1 : current.getFullYear();
  const month = recurrence === "yearly" ? current.getMonth() : current.getMonth() + 1;
  const targetMonth = new Date(year, month, 1, 12);
  const lastDay = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0, 12).getDate();
  targetMonth.setDate(Math.min(current.getDate(), lastDay));
  return localDateString(targetMonth);
}

export function urgencyFor(dueDate, today = localDateString()) {
  const days = daysUntil(dueDate, today);
  if (days < 0) return { band: "overdue", label: `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"}` };
  if (days === 0) return { band: "today", label: "Due today" };
  if (days <= 7) return { band: "soon", label: `Due in ${days} day${days === 1 ? "" : "s"}` };
  if (days <= 30) return { band: "later", label: `Due in ${days} days` };
  return { band: "later", label: dateFromString(dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) };
}

export function validateEntry(entry) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return false;
  if (typeof entry.id !== "string" || !entry.id.trim() || entry.id.length > 100) return false;
  if (entry.nextEntryId !== undefined && (typeof entry.nextEntryId !== "string" || !entry.nextEntryId.trim() || entry.nextEntryId.length > 100)) return false;
  if (typeof entry.title !== "string" || !entry.title.trim() || entry.title.length > 120) return false;
  if (!KINDS.has(entry.kind) || !isValidDateString(entry.dueDate)) return false;
  if (entry.amount !== null && (typeof entry.amount !== "number" || !Number.isFinite(entry.amount) || entry.amount < 0)) return false;
  return RECURRENCES.has(entry.recurrence) && typeof entry.done === "boolean";
}

export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new TypeError("That file is not valid JSON.");
  }
  if (!data || data.version !== DATA_VERSION || !Array.isArray(data.entries) || !data.entries.every(validateEntry)) {
    throw new TypeError("This backup is not a valid Due Day calendar file.");
  }
  const ids = data.entries.map((entry) => entry.id);
  if (new Set(ids).size !== ids.length) throw new TypeError("This backup contains duplicate entry IDs.");
  return data.entries.map((entry) => ({ ...entry }));
}

export function createBackup(entries) {
  return JSON.stringify({ version: DATA_VERSION, entries }, null, 2);
}

export function formatAmount(amount) {
  if (amount === null) return "";
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(amount);
}
