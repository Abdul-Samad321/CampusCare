type CampusDateInput = string | number | Date;

function toDate(dateInput: CampusDateInput): Date | null {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatCampusDateTime(dateInput: CampusDateInput): string {
  const date = toDate(dateInput);
  if (!date) return "Date unavailable";

  return new Intl.DateTimeFormat("en-PK", {
    timeZone: "Asia/Karachi",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatCampusDate(dateInput: CampusDateInput): string {
  const date = toDate(dateInput);
  if (!date) return "Date unavailable";

  return new Intl.DateTimeFormat("en-PK", {
    timeZone: "Asia/Karachi",
    dateStyle: "medium",
  }).format(date);
}

export function formatCampusDateKey(dateInput: CampusDateInput): string {
  const date = toDate(dateInput);
  if (!date) return "";

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}
