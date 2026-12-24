import { expect, test } from 'vitest'
import { formatPlace } from './place.ts'
import { formatChance, formatTemperature, formatWind, toCelsius, toKmh } from './units.ts'

test('rounds temperatures and never shows -0', () => {
  expect(formatTemperature(21.5)).toBe('22°')
  expect(formatTemperature(-0.3)).toBe('0°')
  expect(formatTemperature(-7.8)).toBe('-8°')
})

test('labels wind with the matching unit', () => {
  expect(formatWind(12.3, 'celsius')).toBe('12 km/h')
  expect(formatWind(7.6, 'fahrenheit')).toBe('8 mph')
})

test('tells a zero chance of rain apart from missing data', () => {
  expect(formatChance(0)).toBe('0%')
  expect(formatChance(null)).toBe('No data')
})

test('converts only when the value is not metric already', () => {
  expect(toCelsius(20, 'celsius')).toBe(20)
  expect(toCelsius(212, 'fahrenheit')).toBe(100)
  expect(toKmh(10, 'celsius')).toBe(10)
  expect(toKmh(10, 'fahrenheit')).toBeCloseTo(16.09)
})

test('describes a place without repeating its name or inventing gaps', () => {
  const at = { latitude: 0, longitude: 0 }
  expect(formatPlace({ ...at, name: 'Paris', region: 'Texas', country: 'United States' })).toBe(
    'Texas, United States',
  )
  expect(formatPlace({ ...at, name: 'Tokyo', region: 'Tokyo', country: 'Japan' })).toBe('Japan')
  expect(formatPlace({ ...at, name: 'My location' })).toBe('')
})
