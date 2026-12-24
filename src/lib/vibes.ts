import type { DayForecast, Forecast, Units } from '../types/weather.ts'
import { toCelsius, toKmh } from './units.ts'
import { getCondition } from './weatherCodes.ts'

export interface FitItem {
  icon: string
  label: string
}

export type DayRating = 'W day' | 'Mid' | 'L day'

const HOT = 35
const FREEZING = 0
const RAIN_LIKELY = 50
const WINDY = 40

/** A one-line mood for right now. Risky weather gets advice first, jokes second. */
export function getVibe({ current, units }: Forecast): string {
  const { mood } = getCondition(current.weatherCode)
  const feelsLike = toCelsius(current.feelsLike, units)

  if (mood === 'storm') return 'Stay inside, the sky is beefing'
  if (feelsLike >= HOT) return 'Dangerously hot. Hydrate, no cap'
  if (feelsLike <= -15) return 'Dangerously cold. Bed rot approved'
  if (mood === 'snow') return 'Snow globe core'
  if (mood === 'rain') return 'Sad playlist weather'
  if (mood === 'fog') return 'Mysterious era'
  if (feelsLike <= FREEZING) return 'It’s giving freezer aisle'
  if (mood === 'cloudy') return 'Lowkey cozy, highkey grey'
  if (!current.isDay) return 'Main character night walk'
  if (feelsLike < 15) return 'Crisp. Iced coffee anyway'
  return 'Go touch grass, it’s immaculate'
}

/** What to wear for the next 12 hours. */
export function getFit({ current, hours, units }: Forecast): FitItem[] {
  const feelsLike = toCelsius(current.feelsLike, units)
  const upcoming = hours.slice(0, 12)
  const moods = [current, ...upcoming].map(({ weatherCode }) => getCondition(weatherCode).mood)
  const fit = [baseLayer(feelsLike)]

  if (feelsLike <= FREEZING) fit.push({ icon: '🧣', label: 'Scarf and gloves' })
  if (moods.includes('snow')) fit.push({ icon: '🥾', label: 'Chunky boots' })
  if (
    moods.includes('rain') ||
    moods.includes('storm') ||
    upcoming.some(({ rainChance }) => (rainChance ?? 0) >= RAIN_LIKELY)
  ) {
    fit.push({ icon: '☔', label: 'Umbrella' })
  }
  if (toKmh(current.windSpeed, units) >= WINDY) fit.push({ icon: '🌬️', label: 'Windbreaker' })
  if (current.isDay && getCondition(current.weatherCode).mood === 'clear') {
    fit.push({ icon: '🕶️', label: 'Shades and SPF' })
  }
  if (feelsLike >= 28) fit.push({ icon: '🧋', label: 'Cold drink' })

  return fit
}

function baseLayer(feelsLike: number): FitItem {
  if (feelsLike <= 5) return { icon: '🧥', label: 'Big puffer' }
  if (feelsLike < 15) return { icon: '🧥', label: 'Jacket and layers' }
  if (feelsLike < 22) return { icon: '👕', label: 'Hoodie' }
  return { icon: '👕', label: 'Baggy tee' }
}

export function rateDay(day: DayForecast, units: Units): DayRating {
  const { mood } = getCondition(day.weatherCode)
  const high = toCelsius(day.high, units)
  const rainChance = day.rainChance ?? 0

  if (mood === 'storm' || high >= HOT || high <= -10 || (mood === 'rain' && rainChance >= 70)) {
    return 'L day'
  }
  if ((mood === 'clear' || mood === 'cloudy') && high >= 15 && high <= 30 && rainChance < 30) {
    return 'W day'
  }
  return 'Mid'
}

export function getShareText(place: string, forecast: Forecast): string {
  const { current, units } = forecast
  const { icon, label } = getCondition(current.weatherCode, current.isDay)
  const unit = units === 'celsius' ? '°C' : '°F'
  return `${place}: ${Math.round(current.temperature) + 0}${unit}, ${label} ${icon}\n${getVibe(forecast)}`
}
