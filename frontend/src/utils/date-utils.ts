/**
 * Date and Time Utilities
 * UrbanCool AI / ClimateTwin — Dynamic Localized Dates
 */

/**
 * Format a Date object to YYYY-MM-DD
 */
export function formatISODate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Format a Date object or ISO string to "13 Oct 2026"
 */
export function formatDisplayDate(date: Date | string = new Date()): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Get weekday name, e.g. "Tuesday"
 */
export function getWeekdayName(date: Date | string = new Date()): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", { weekday: "long" });
}

/**
 * Get localized current time string, e.g. "9:25 AM"
 */
export function formatTimeString(date: Date = new Date()): string {
  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Return an array of 5 dynamic dates starting from today
 */
export function getDynamic5DayDates(startDate: Date = new Date()): {
  date: string;
  dayLabel: string;
  dayName: string;
}[] {
  return [0, 1, 2, 3, 4].map((offset) => {
    const d = new Date(startDate);
    d.setDate(d.getDate() + offset);
    return {
      date: formatISODate(d),
      dayLabel: offset === 0 ? "Day 1 (Today)" : `Day ${offset + 1}`,
      dayName: getWeekdayName(d),
    };
  });
}
