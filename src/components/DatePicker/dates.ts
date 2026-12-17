// Store calendar days as UTC midnights. Only "today" depends on the user's time zone.
export const dayMs = 86_400_000

export function calendarDay(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return
  const day = Date.parse(value)
  if (Number.isFinite(day) && new Date(day).toISOString().startsWith(value)) return day
}

export function localToday() {
  const now = new Date()
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
}

export function shiftMonth(day: number, months: number) {
  const target = new Date(day)
  const original = target.getUTCDate()
  target.setUTCMonth(target.getUTCMonth() + months + 1, 0)
  target.setUTCDate(Math.min(original, target.getUTCDate()))
  return target.getTime()
}
