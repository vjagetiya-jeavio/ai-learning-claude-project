import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { formatHour, formatTime, formatWeekday, nextHours } from './time.ts'

const hours = ['2026-07-01', '2026-07-02', '2026-07-03'].flatMap((date) =>
  Array.from({ length: 24 }, (_, hour) => ({ time: `${date}T${String(hour).padStart(2, '0')}:00` })),
)

test('nextHours starts at the current hour, not midnight', () => {
  const next = nextHours(hours, '2026-07-01T14:45')
  expect(next).toHaveLength(24)
  expect(next[0].time).toBe('2026-07-01T14:00')
})

test('nextHours still gives a full 24 hours late in the evening', () => {
  const next = nextHours(hours, '2026-07-01T23:59')
  expect(next).toHaveLength(24)
  expect(next[0].time).toBe('2026-07-01T23:00')
  expect(next[23].time).toBe('2026-07-02T22:00')
})

test.each([
  ['2026-07-01T00:05', '12:05 AM', '12 AM'],
  ['2026-07-01T09:30', '9:30 AM', '9 AM'],
  ['2026-07-01T12:00', '12:00 PM', '12 PM'],
  ['2026-07-01T23:59', '11:59 PM', '11 PM'],
])('formats %s as %s and %s', (time, full, short) => {
  expect(formatTime(time)).toBe(full)
  expect(formatHour(time)).toBe(short)
})

describe.each(['Pacific/Kiritimati', 'Pacific/Pago_Pago', 'America/New_York'])('viewer in %s', (zone) => {
  beforeEach(() => vi.stubEnv('TZ', zone))
  afterEach(() => vi.unstubAllEnvs())

  test('shows the forecast location’s own day and time', () => {
    // Proves the viewer's timezone really changed.
    expect(new Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone)
    expect(formatWeekday('2026-07-01')).toBe('Wednesday')
    expect(formatTime('2026-07-01T05:47')).toBe('5:47 AM')
  })
})
