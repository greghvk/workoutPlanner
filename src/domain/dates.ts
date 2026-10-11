const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * Days since 1970-01-01 for the calendar date `date` falls on in local time.
 * Built from the local year/month/day, so daylight-saving shifts never skip or repeat a day.
 */
export function localDayNumber(date: Date): number {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY)
}
