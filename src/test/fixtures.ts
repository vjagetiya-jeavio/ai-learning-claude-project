import type { Forecast } from '../types/weather.ts'

export const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
export const SEARCH_URL = 'https://geocoding-api.open-meteo.com/v1/search'

const DATES = Array.from({ length: 7 }, (_, i) => `2026-07-0${i + 1}`)
const HOURS = DATES.flatMap((date) =>
  Array.from({ length: 24 }, (_, hour) => `${date}T${String(hour).padStart(2, '0')}:00`),
)

interface ResponseOptions {
  now?: string
  temperature?: number
  weatherCode?: number
  isDay?: boolean
}

/** An Open-Meteo forecast response. Each hour's temperature is its position in the list. */
export function forecastResponse({
  now = '2026-07-01T14:15',
  temperature = 21.4,
  weatherCode = 0,
  isDay = true,
}: ResponseOptions = {}) {
  return {
    current: {
      time: now,
      temperature_2m: temperature,
      apparent_temperature: temperature - 1,
      relative_humidity_2m: 56,
      wind_speed_10m: 12.3,
      weather_code: weatherCode,
      is_day: isDay ? 1 : 0,
    },
    hourly: {
      time: HOURS,
      temperature_2m: HOURS.map((_, i) => i),
      precipitation_probability: HOURS.map(() => 10),
      weather_code: HOURS.map(() => weatherCode),
      is_day: HOURS.map((time) => (time.slice(11, 13) >= '06' ? 1 : 0)),
    },
    daily: {
      time: DATES,
      temperature_2m_max: DATES.map((_, i) => 24 + i),
      temperature_2m_min: DATES.map((_, i) => 11 + i),
      precipitation_probability_max: DATES.map((_, i) => (i === 6 ? null : i * 10)),
      weather_code: DATES.map(() => weatherCode),
      sunrise: DATES.map((date) => `${date}T05:47`),
      sunset: DATES.map((date) => `${date}T21:58`),
    },
  }
}

export const cityResponse = {
  results: [
    {
      id: 1,
      name: 'Paris',
      latitude: 48.85,
      longitude: 2.35,
      admin1: 'Île-de-France',
      country: 'France',
      population: 2138551,
    },
    { id: 2, name: 'Paris', latitude: 33.66, longitude: -95.56, admin1: 'Texas', country: 'United States' },
  ],
}

/** A mild, clear afternoon in app types. */
export function makeForecast(
  current: Partial<Forecast['current']> = {},
  rest: Partial<Omit<Forecast, 'current'>> = {},
): Forecast {
  return {
    units: 'celsius',
    current: {
      time: '2026-07-01T14:15',
      temperature: 20,
      feelsLike: 20,
      humidity: 50,
      windSpeed: 10,
      weatherCode: 0,
      isDay: true,
      ...current,
    },
    hours: [],
    days: [],
    ...rest,
  }
}
