import type { Forecast } from '../types/weather.ts'
import { getCondition } from './weatherCodes.ts'
import type { Mood } from './weatherCodes.ts'

export type Theme = Mood | 'night' | 'welcome'

/** Picks the page colours in `src/index.css` from the current weather. */
export function getTheme(forecast: Forecast | undefined): Theme {
  if (!forecast) return 'welcome'
  const { weatherCode, isDay } = forecast.current
  const { mood } = getCondition(weatherCode)
  return !isDay && (mood === 'clear' || mood === 'cloudy') ? 'night' : mood
}
