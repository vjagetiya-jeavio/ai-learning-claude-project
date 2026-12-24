export type Units = 'celsius' | 'fahrenheit'

export interface Location {
  name: string
  region?: string
  country?: string
  latitude: number
  longitude: number
}

export interface CityResult extends Location {
  id: number
}

/** Times are local to the forecast location, with no offset: `2026-07-01T14:00`. */
export interface CurrentWeather {
  time: string
  temperature: number
  feelsLike: number
  humidity: number
  windSpeed: number
  weatherCode: number
  isDay: boolean
}

export interface HourForecast {
  time: string
  temperature: number
  rainChance: number | null
  weatherCode: number
  isDay: boolean
}

export interface DayForecast {
  date: string
  high: number
  low: number
  rainChance: number | null
  weatherCode: number
  sunrise: string
  sunset: string
}

export interface Forecast {
  /** The units these numbers are in, which can lag behind the switch while refetching. */
  units: Units
  current: CurrentWeather
  hours: HourForecast[]
  days: DayForecast[]
}
