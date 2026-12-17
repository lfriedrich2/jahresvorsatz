export function localIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function localMonthKey(date = new Date()): string {
  return localIsoDate(date).slice(0, 7);
}

export function isMonthInFuture(month: string, now = new Date()): boolean {
  return month > localMonthKey(now);
}

export function trackingCutoffDate(year: number, now = new Date()): string {
  const today = localIsoDate(now);
  const start = `${year}-01-01`;
  const end = `${year}-12-31`;
  if (today < start) return `${year - 1}-12-31`;
  if (today > end) return end;
  return today;
}

export function elapsedMonthsInYear(year: number, now = new Date()): number {
  if (now.getFullYear() < year) return 0;
  if (now.getFullYear() > year) return 12;
  return now.getMonth() + 1;
}
