import { expect, test } from 'vitest'
import { getTheme } from './theme.ts'
import { getCondition } from './weatherCodes.ts'
import { makeForecast } from '../test/fixtures.ts'

test.each([
  0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95,
  96, 97, 99,
])('knows WMO code %i', (code) => {
  expect(getCondition(code).label).not.toBe('Unknown')
})

test('falls back for a code it does not know', () => {
  expect(getCondition(42)).toMatchObject({ label: 'Unknown', mood: 'cloudy' })
})

test('uses a night icon after dark only where one exists', () => {
  expect(getCondition(0, true).icon).toBe('☀️')
  expect(getCondition(0, false).icon).toBe('🌙')
  expect(getCondition(63, false).icon).toBe(getCondition(63, true).icon)
})

test.each([
  [0, true, 'clear'],
  [0, false, 'night'],
  [3, false, 'night'],
  [63, false, 'rain'],
  [95, true, 'storm'],
] as const)('code %i with isDay %s uses the %s theme', (weatherCode, isDay, theme) => {
  expect(getTheme(makeForecast({ weatherCode, isDay }))).toBe(theme)
})

test('uses the welcome theme before there is a forecast', () => {
  expect(getTheme(undefined)).toBe('welcome')
})
