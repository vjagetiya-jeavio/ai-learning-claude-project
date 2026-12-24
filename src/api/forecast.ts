import { z } from 'zod'
import { nextHours } from '../lib/time.ts'
import type { Forecast, Location, Units } from '../types/weather.ts'
import { getJson } from './client.ts'

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'

const forecastSchema = z.object({
  current: z.object({
    time: z.string(),
    temperature_2m: z.number(),
    apparent_temperature: z.number(),
    relative_humidity_2m: z.number(),
    wind_speed_10m: z.number(),
    weather_code: z.number(),
    is_day: z.number(),
  }),
  hourly: z.object({
    time: z.array(z.string()),
    temperature_2m: z.array(z.number()),
    precipitation_probability: z.array(z.number().nullable()),
    weather_code: z.array(z.number()),
    is_day: z.array(z.number()),
  }),
  daily: z.object({
    time: z.array(z.string()),
    temperature_2m_max: z.array(z.number()),
    temperature_2m_min: z.array(z.number()),
    precipitation_probability_max: z.array(z.number().nullable()),
    weather_code: z.array(z.number()),
    sunrise: z.array(z.string()),
    sunset: z.array(z.string()),
  }),
})

export async function getForecast(
  { latitude, longitude }: Pick<Location, 'latitude' | 'longitude'>,
  units: Units,
  signal?: AbortSignal,
): Promise<Forecast> {
  const { current, hourly, daily } = await getJson(
    FORECAST_URL,
    {
      latitude: String(latitude),
      longitude: String(longitude),
      current:
        'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day',
      hourly: 'temperature_2m,precipitation_probability,weather_code,is_day',
      daily:
        'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code,sunrise,sunset',
      temperature_unit: units,
      wind_speed_unit: units === 'celsius' ? 'kmh' : 'mph',
      timezone: 'auto',
      forecast_days: '7',
    },
    forecastSchema,
    signal,
  )

  const hours = hourly.time.map((time, i) => ({
    time,
    temperature: hourly.temperature_2m[i],
    rainChance: hourly.precipitation_probability[i],
    weatherCode: hourly.weather_code[i],
    isDay: hourly.is_day[i] === 1,
  }))

  return {
    units,
    current: {
      time: current.time,
      temperature: current.temperature_2m,
      feelsLike: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      windSpeed: current.wind_speed_10m,
      weatherCode: current.weather_code,
      isDay: current.is_day === 1,
    },
    hours: nextHours(hours, current.time),
    days: daily.time.map((date, i) => ({
      date,
      high: daily.temperature_2m_max[i],
      low: daily.temperature_2m_min[i],
      rainChance: daily.precipitation_probability_max[i],
      weatherCode: daily.weather_code[i],
      sunrise: daily.sunrise[i],
      sunset: daily.sunset[i],
    })),
  }
}
