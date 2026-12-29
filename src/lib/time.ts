import { format, startOfDay, endOfDay } from "date-fns";

export const OFFICE_START_HOUR = 10;
export const OFFICE_END_HOUR = 19;

/**
 * Format seconds into HH:MM:SS for live timer and session durations.
 */
export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}

/**
 * Format seconds into compact human-readable hours & minutes (e.g. "2h 15m").
 */
export function formatHoursMinutes(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

/**
 * Convert a browser-local YYYY-MM-DD date string (or today) into UTC ISO bounds.
 */
export function localDayToUtcRange(dateStr?: string): {
  startUtc: string;
  endUtc: string;
  dateStr: string;
} {
  const baseDate = dateStr ? new Date(`${dateStr}T12:00:00`) : new Date();
  const start = startOfDay(baseDate);
  const end = endOfDay(baseDate);
  return {
    startUtc: start.toISOString(),
    endUtc: end.toISOString(),
    dateStr: format(baseDate, "yyyy-MM-dd"),
  };
}
