import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { FORECAST_URL, forecastResponse, SEARCH_URL } from '../test/fixtures.ts'
import { server } from '../test/server.ts'
import { searchCities } from './cities.ts'
import { getForecast } from './forecast.ts'

const paris = { latitude: 48.85, longitude: 2.35 }

function captureForecastParams() {
  const seen: URLSearchParams[] = []
  server.use(
    http.get(FORECAST_URL, ({ request }) => {
      seen.push(new URL(request.url).searchParams)
      return HttpResponse.json(forecastResponse())
    }),
  )
  return seen
}

test('asks for local time and matching units', async () => {
  const seen = captureForecastParams()
  await getForecast(paris, 'celsius')
  await getForecast(paris, 'fahrenheit')

  expect(Object.fromEntries(seen[0])).toMatchObject({
    latitude: '48.85',
    longitude: '2.35',
    timezone: 'auto',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
  })
  expect(Object.fromEntries(seen[1])).toMatchObject({
    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph',
  })
})

test('maps the response to app types', async () => {
  const forecast = await getForecast(paris, 'celsius')

  expect(forecast.current).toEqual({
    time: '2026-07-01T14:15',
    temperature: 21.4,
    feelsLike: 20.4,
    humidity: 56,
    windSpeed: 12.3,
    weatherCode: 0,
    isDay: true,
  })
  expect(forecast.hours).toHaveLength(24)
  expect(forecast.hours[0]).toMatchObject({ time: '2026-07-01T14:00', temperature: 14 })
  expect(forecast.days).toHaveLength(7)
  expect(forecast.days[6]).toMatchObject({ date: '2026-07-07', high: 30, low: 17, rainChance: null })
})

test('reports the reason Open-Meteo gives for a bad request', async () => {
  server.use(
    http.get(FORECAST_URL, () =>
      HttpResponse.json({ error: true, reason: 'Latitude out of range' }, { status: 400 }),
    ),
  )
  await expect(getForecast(paris, 'celsius')).rejects.toMatchObject({
    status: 400,
    message: 'Latitude out of range',
  })
})

test('copes with an error that is not JSON', async () => {
  server.use(http.get(FORECAST_URL, () => new HttpResponse('Bad gateway', { status: 502 })))
  await expect(getForecast(paris, 'celsius')).rejects.toThrow('Request failed with status 502')
})

test('rejects a response with an unexpected shape', async () => {
  server.use(http.get(FORECAST_URL, () => HttpResponse.json({ current: {} })))
  await expect(getForecast(paris, 'celsius')).rejects.toThrow()
})

test('finds cities, and treats missing results as no matches', async () => {
  expect(await searchCities('Paris')).toMatchObject([
    { id: 1, name: 'Paris', region: 'Île-de-France', country: 'France' },
    { id: 2, name: 'Paris', region: 'Texas', country: 'United States' },
  ])

  server.use(http.get(SEARCH_URL, () => HttpResponse.json({ generationtime_ms: 0.5 })))
  expect(await searchCities('Qwxzy')).toEqual([])
})
