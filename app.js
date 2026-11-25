import { createBackup, dateFromString, daysUntil, formatAmount, localDateString, nextDueDate, parseBackup, STORAGE_KEY, urgencyFor } from "./app-core.js";

const $ = (selector) => document.querySelector(selector);
const calendarDays = $("#calendar-days");
const entryList = $("#entry-list");
const monthLabel = $("#month-label");
const selectedTitle = $("#selected-title");
const liveMessage = $("#live-message");
const storageNotice = $("#storage-notice");
const today = localDateString();
let entries = [];
let currentMonth = dateFromString(today);
let selectedDate = today;

function announce(message) {
  liveMessage.textContent = message;
}

function saveEntries() {
  try {
    localStorage.setItem(STORAGE_KEY, createBackup(entries));
    storageNotice.hidden = true;
  } catch {
    storageNotice.textContent = "Your browser could not save this calendar. Keep this tab open and export a backup before leaving.";
    storageNotice.hidden = false;
  }
}

function loadEntries() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) entries = parseBackup(saved);
  } catch {
    storageNotice.textContent = "Saved calendar data could not be read. You can import a backup to restore it.";
    storageNotice.hidden = false;
  }
}

function itemLabel(entry) {
  return entry.kind === "bill" ? "Bill" : "Renewal";
}

function entriesForDate(date) {
  return entries.filter((entry) => entry.dueDate === date);
}

function renderCalendar() {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  monthLabel.textContent = currentMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  calendarDays.replaceChildren();

  const firstDay = new Date(year, month, 1, 12);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - mondayOffset, 12);
  let week;

  for (let index = 0; index < 42; index += 1) {
    if (index % 7 === 0) {
      week = document.createElement("div");
      week.className = "calendar-week";
      week.setAttribute("role", "row");
      calendarDays.append(week);
    }
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const dateString = localDateString(date);
    const dayEntries = entriesForDate(dateString);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "day-cell";
    button.setAttribute("role", "gridcell");
    button.setAttribute("aria-pressed", String(selectedDate === dateString));
    if (date.getMonth() !== month) button.classList.add("muted");
    if (dateString === today) button.classList.add("today");
    if (selectedDate === dateString) button.classList.add("selected");
    button.setAttribute("aria-label", `${date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}${dayEntries.length ? `, ${dayEntries.length} item${dayEntries.length === 1 ? "" : "s"}` : ""}`);
    const number = document.createElement("span");
    number.className = "day-number";
    number.textContent = String(date.getDate());
    button.append(number);
    const dots = document.createElement("span");
    dots.className = "event-dots";
    dots.setAttribute("aria-hidden", "true");
    dayEntries.slice(0, 4).forEach((entry) => {
      const dot = document.createElement("span");
      dot.className = `event-dot ${entry.done ? "later" : urgencyFor(entry.dueDate, today).band}`;
      dots.append(dot);
    });
    button.append(dots);
    if (dayEntries.length > 4) {
      const count = document.createElement("span");
      count.className = "day-count";
      count.textContent = `+${dayEntries.length - 4}`;
      button.append(count);
    }
    button.addEventListener("click", () => {
      selectedDate = dateString;
      if (date.getMonth() !== currentMonth.getMonth() || date.getFullYear() !== currentMonth.getFullYear()) currentMonth = new Date(date.getFullYear(), date.getMonth(), 1, 12);
      render();
    });
    week.append(button);
  }
}

function createEntryCard(entry) {
  const card = document.createElement("article");
  const urgency = urgencyFor(entry.dueDate, today);
  card.className = `entry-card ${entry.done ? "done" : urgency.band}`;
  const stripe = document.createElement("span");
  stripe.className = "entry-stripe";
  stripe.setAttribute("aria-hidden", "true");
  const main = document.createElement("div");
  main.className = "entry-main";
  const title = document.createElement("h3");
  title.className = "entry-title";
  title.textContent = entry.title;
  const meta = document.createElement("div");
  meta.className = "entry-meta";
  const due = dateFromString(entry.dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  const amount = formatAmount(entry.amount);
  meta.textContent = `${itemLabel(entry)}${amount ? ` · ${amount}` : ""}${entry.recurrence !== "none" ? ` · ${entry.recurrence}` : ""} · ${due}`;
  main.append(title, meta);
  if (entry.done) {
    const status = document.createElement("span");
    status.className = "entry-status urgency later";
    status.textContent = "Done";
    main.append(status);
  }
  const actions = document.createElement("div");
  actions.className = "entry-actions";
  if (!entry.done) {
    const badge = document.createElement("span");
    badge.className = `urgency ${urgency.band}`;
    badge.textContent = urgency.label;
    actions.append(badge);
  }
  const action = document.createElement("button");
  action.type = "button";
  action.className = "entry-action";
  action.textContent = entry.done ? "Undo" : "Mark done";
  action.setAttribute("aria-label", `${entry.done ? "Mark as not done" : "Mark done"}: ${entry.title}`);
  action.addEventListener("click", () => {
    if (entry.done) {
      const descendants = new Set();
      let nextId = entry.nextEntryId;
      while (nextId && !descendants.has(nextId)) {
        descendants.add(nextId);
        nextId = entries.find((item) => item.id === nextId)?.nextEntryId;
      }
      entries = entries
        .filter((item) => !descendants.has(item.id))
        .map((item) => {
          if (item.id !== entry.id) return item;
          const restored = { ...item, done: false };
          delete restored.nextEntryId;
          return restored;
        });
    } else {
      const nextDate = nextDueDate(entry.dueDate, entry.recurrence);
      const nextId = nextDate ? crypto.randomUUID() : null;
      entries = entries.map((item) => item.id === entry.id
        ? { ...item, done: true, ...(nextId ? { nextEntryId: nextId } : {}) }
        : item);
      if (nextDate && nextId) {
        const { nextEntryId: _previousNextId, ...nextEntry } = entry;
        entries.push({ ...nextEntry, id: nextId, dueDate: nextDate, done: false });
      }
    }
    saveEntries();
    render();
    announce(entry.done
      ? `${entry.title} marked not done${entry.nextEntryId ? "; future dates from that repeat were removed." : "."}`
      : `${entry.title} marked done${entry.recurrence === "none" ? "." : "; next date added."}`);
  });
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "entry-action";
  remove.textContent = "Remove";
  remove.setAttribute("aria-label", `Remove ${entry.title}`);
  remove.addEventListener("click", () => {
    entries = entries.filter((item) => item.id !== entry.id);
    saveEntries();
    render();
    announce(`${entry.title} removed.`);
  });
  actions.append(action, remove);
  card.append(stripe, main, actions);
  return card;
}

function renderEntries() {
  const dateEntries = entriesForDate(selectedDate).sort((a, b) => a.title.localeCompare(b.title));
  const isToday = selectedDate === today;
  selectedTitle.textContent = isToday ? "Today" : dateFromString(selectedDate).toLocaleDateString(undefined, { month: "long", day: "numeric" });
  entryList.replaceChildren();
  if (!dateEntries.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "Nothing listed for this date. That’s a little breathing room.";
    entryList.append(empty);
    return;
  }
  dateEntries.forEach((entry) => entryList.append(createEntryCard(entry)));
}

function renderSummary() {
  const open = entries.filter((entry) => !entry.done);
  $("#open-count").textContent = String(open.length);
  $("#soon-count").textContent = String(open.filter((entry) => {
    const remaining = daysUntil(entry.dueDate, today);
    return remaining >= 0 && remaining <= 7;
  }).length);
}

function render() {
  renderCalendar();
  renderEntries();
  renderSummary();
}

$("#entry-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const formData = new FormData(form);
  const amountText = String(formData.get("amount")).trim();
  const amount = amountText === "" ? null : Number(amountText);
  if (amount !== null && (!Number.isFinite(amount) || amount < 0)) {
    $("#entry-amount").setCustomValidity("Enter an amount of zero or more.");
    $("#entry-amount").reportValidity();
    return;
  }
  $("#entry-amount").setCustomValidity("");
  const entry = {
    id: crypto.randomUUID(),
    title: String(formData.get("title")).trim(),
    kind: String(formData.get("kind")),
    dueDate: String(formData.get("dueDate")),
    amount,
    recurrence: String(formData.get("recurrence")),
    done: false,
  };
  entries.push(entry);
  selectedDate = entry.dueDate;
  const due = dateFromString(entry.dueDate);
  currentMonth = new Date(due.getFullYear(), due.getMonth(), 1, 12);
  saveEntries();
  form.reset();
  $("#entry-date").value = today;
  render();
  announce(`${entry.title} added to the calendar.`);
});

$("#previous-month").addEventListener("click", () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1, 12);
  renderCalendar();
});
$("#next-month").addEventListener("click", () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1, 12);
  renderCalendar();
});
$("#go-today").addEventListener("click", () => {
  currentMonth = dateFromString(today);
  selectedDate = today;
  render();
});

$("#export-data").addEventListener("click", () => {
  const blob = new Blob([createBackup(entries)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `due-day-backup-${today}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 0);
  announce("Calendar backup exported.");
});

$("#import-trigger").addEventListener("click", () => $("#import-file").click());
$("#import-file").addEventListener("change", async (event) => {
  const file = event.currentTarget.files?.[0];
  if (!file) return;
  try {
    const imported = parseBackup(await file.text());
    if (!window.confirm(`Replace your ${entries.length} current item${entries.length === 1 ? "" : "s"} with ${imported.length} imported item${imported.length === 1 ? "" : "s"}?`)) return;
    entries = imported;
    saveEntries();
    selectedDate = today;
    currentMonth = dateFromString(today);
    render();
    announce(`${entries.length} calendar item${entries.length === 1 ? "" : "s"} imported.`);
  } catch (error) {
    storageNotice.textContent = error instanceof Error ? error.message : "The backup could not be imported.";
    storageNotice.hidden = false;
  } finally {
    event.currentTarget.value = "";
  }
});

loadEntries();
$("#entry-date").value = today;
render();
