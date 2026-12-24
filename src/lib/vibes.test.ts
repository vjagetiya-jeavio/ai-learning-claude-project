import { describe, expect, test } from 'vitest'
import { makeForecast } from '../test/fixtures.ts'
import type { DayForecast, HourForecast } from '../types/weather.ts'
import { getFit, getShareText, getVibe, rateDay } from './vibes.ts'

const hour: HourForecast = {
  time: '2026-07-01T14:00',
  temperature: 20,
  rainChance: 0,
  weatherCode: 0,
  isDay: true,
}

const day: DayForecast = {
  date: '2026-07-01',
  high: 24,
  low: 14,
  rainChance: 5,
  weatherCode: 0,
  sunrise: '2026-07-01T05:47',
  sunset: '2026-07-01T21:58',
}

describe('getVibe', () => {
  test.each([
    ['a storm, even when hot', { weatherCode: 95, feelsLike: 40 }, /stay inside/i],
    ['extreme heat', { feelsLike: 36 }, /dangerously hot/i],
    ['extreme cold, even in snow', { weatherCode: 73, feelsLike: -20 }, /dangerously cold/i],
    ['snow', { weatherCode: 73, feelsLike: -2 }, /snow globe/i],
    ['rain', { weatherCode: 63 }, /sad playlist/i],
    ['fog', { weatherCode: 45 }, /mysterious/i],
    ['a dry freeze', { feelsLike: -3 }, /freezer aisle/i],
    ['cloud', { weatherCode: 3 }, /cozy/i],
    ['a clear night', { isDay: false }, /night walk/i],
    ['a cool clear day', { feelsLike: 10 }, /iced coffee/i],
    ['a perfect day', {}, /touch grass/i],
  ])('fits %s', (_, current, expected) => {
    expect(getVibe(makeForecast(current))).toMatch(expected)
  })

  test('gives the same answer in either unit', () => {
    expect(getVibe(makeForecast({ feelsLike: 98 }, { units: 'fahrenheit' }))).toMatch(/dangerously hot/i)
    expect(getVibe(makeForecast({ feelsLike: 70 }, { units: 'fahrenheit' }))).toMatch(/touch grass/i)
  })
})

describe('getFit', () => {
  const fit = (...args: Parameters<typeof makeForecast>) =>
    getFit(makeForecast(...args)).map(({ label }) => label)

  test.each([
    [-5, 'Big puffer'],
    [10, 'Jacket and layers'],
    [18, 'Hoodie'],
    [25, 'Baggy tee'],
  ])('picks a base layer for %i°C', (feelsLike, label) => {
    expect(fit({ feelsLike })[0]).toBe(label)
  })

  test('packs for snow and cold', () => {
    expect(fit({ feelsLike: -5, weatherCode: 73 })).toEqual(['Big puffer', 'Scarf and gloves', 'Chunky boots'])
  })

  test('adds an umbrella when rain is likely later, but not beyond 12 hours', () => {
    const dry = Array.from({ length: 12 }, () => hour)
    expect(fit({}, { hours: [hour, { ...hour, rainChance: 60 }] })).toContain('Umbrella')
    expect(fit({}, { hours: [...dry, { ...hour, rainChance: 60 }] })).not.toContain('Umbrella')
    expect(fit({}, { hours: [{ ...hour, rainChance: null }] })).not.toContain('Umbrella')
  })

  test('adds a windbreaker at the same real speed in either unit', () => {
    expect(fit({ windSpeed: 30 })).not.toContain('Windbreaker')
    expect(fit({ windSpeed: 30, feelsLike: 70 }, { units: 'fahrenheit' })).toContain('Windbreaker')
  })

  test('adds shades in daytime sun only, and a cold drink in heat', () => {
    expect(fit({ feelsLike: 30 })).toEqual(['Baggy tee', 'Shades and SPF', 'Cold drink'])
    expect(fit({ isDay: false })).not.toContain('Shades and SPF')
  })
})

test.each([
  ['mild and dry', {}, 'W day'],
  ['mild but maybe wet', { rainChance: 40 }, 'Mid'],
  ['light rain', { weatherCode: 61, rainChance: 50 }, 'Mid'],
  ['chilly', { high: 8 }, 'Mid'],
  ['missing rain data', { rainChance: null }, 'W day'],
  ['a washout', { weatherCode: 65, rainChance: 90 }, 'L day'],
  ['a storm', { weatherCode: 95 }, 'L day'],
  ['a heatwave', { high: 39 }, 'L day'],
  ['deep cold', { high: -12 }, 'L day'],
])('rates %s', (_, change, rating) => {
  expect(rateDay({ ...day, ...change }, 'celsius')).toBe(rating)
})

test('share text names the place, temperature with unit, condition and vibe', () => {
  expect(getShareText('Paris', makeForecast())).toBe(
    'Paris: 20°C, Clear sky ☀️\nGo touch grass, it’s immaculate',
  )
  expect(getShareText('Paris', makeForecast({ temperature: 70 }, { units: 'fahrenheit' }))).toContain('70°F')
})
