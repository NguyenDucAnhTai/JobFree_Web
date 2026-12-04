export type AdminDateRangeError = "invalid-date" | "start-not-before-end";

function isDateOnly(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return date.getUTCFullYear() === Number(year)
    && date.getUTCMonth() === Number(month) - 1
    && date.getUTCDate() === Number(day);
}

export function validateAdminDateRange(startInclusive: string, endExclusive: string): AdminDateRangeError | null {
  if (!isDateOnly(startInclusive) || !isDateOnly(endExclusive)) return "invalid-date";
  return startInclusive < endExclusive ? null : "start-not-before-end";
}
