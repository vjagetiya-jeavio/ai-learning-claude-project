// Open-Meteo times are local to the forecast location and have no offset, so these
// helpers read the string itself. `new Date(time)` would use the viewer's timezone.

export function nextHours<T extends { time: string }>(hours: T[], now: string, count = 24): T[] {
  const currentHour = `${now.slice(0, 13)}:00`
  // ISO strings sort in time order.
  return hours.filter(({ time }) => time >= currentHour).slice(0, count)
}

export function formatTime(time: string): string {
  const { hour12, period } = splitHour(time)
  return `${hour12}:${time.slice(14, 16)} ${period}`
}

export function formatHour(time: string): string {
  const { hour12, period } = splitHour(time)
  return `${hour12} ${period}`
}

export function formatWeekday(date: string): string {
  // Parsed and printed in UTC, so the calendar date cannot shift.
  return new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' }).format(
    new Date(`${date.slice(0, 10)}T00:00:00Z`),
  )
}

function splitHour(time: string) {
  const hour = Number(time.slice(11, 13))
  return { hour12: hour % 12 || 12, period: hour < 12 ? 'AM' : 'PM' }
}
