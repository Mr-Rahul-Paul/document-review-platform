function parseIsoDate(isoString: string): Date | null {
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formats a timestamp as time-only (e.g. "10:20 PM") for same-session feedback. */
export function formatTime(isoString: string, fallback = "Just now"): string {
  const date = parseIsoDate(isoString);
  if (!date) return fallback;
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

/** Formats a timestamp with calendar date and time (e.g. "Dec 12, 2026, 10:20 PM"). */
export function formatDateTime(
  isoString: string,
  fallback = "Unknown date",
): string {
  const date = parseIsoDate(isoString);
  if (!date) return fallback;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}
