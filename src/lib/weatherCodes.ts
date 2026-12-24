export type Mood = 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm'

export interface Condition {
  label: string
  icon: string
  mood: Mood
}

interface CodeEntry extends Condition {
  nightIcon?: string
}

// WMO weather codes used by Open-Meteo.
const CODES: Record<number, CodeEntry> = {
  0: { label: 'Clear sky', icon: '☀️', nightIcon: '🌙', mood: 'clear' },
  1: { label: 'Mostly clear', icon: '🌤️', nightIcon: '🌙', mood: 'clear' },
  2: { label: 'Partly cloudy', icon: '⛅', nightIcon: '☁️', mood: 'cloudy' },
  3: { label: 'Overcast', icon: '☁️', mood: 'cloudy' },
  45: { label: 'Fog', icon: '🌫️', mood: 'fog' },
  48: { label: 'Icy fog', icon: '🌫️', mood: 'fog' },
  51: { label: 'Light drizzle', icon: '🌦️', nightIcon: '🌧️', mood: 'rain' },
  53: { label: 'Drizzle', icon: '🌦️', nightIcon: '🌧️', mood: 'rain' },
  55: { label: 'Heavy drizzle', icon: '🌧️', mood: 'rain' },
  56: { label: 'Light freezing drizzle', icon: '🌧️', mood: 'rain' },
  57: { label: 'Freezing drizzle', icon: '🌧️', mood: 'rain' },
  61: { label: 'Light rain', icon: '🌦️', nightIcon: '🌧️', mood: 'rain' },
  63: { label: 'Rain', icon: '🌧️', mood: 'rain' },
  65: { label: 'Heavy rain', icon: '🌧️', mood: 'rain' },
  66: { label: 'Light freezing rain', icon: '🌧️', mood: 'rain' },
  67: { label: 'Freezing rain', icon: '🌧️', mood: 'rain' },
  71: { label: 'Light snow', icon: '🌨️', mood: 'snow' },
  73: { label: 'Snow', icon: '🌨️', mood: 'snow' },
  75: { label: 'Heavy snow', icon: '❄️', mood: 'snow' },
  77: { label: 'Snow grains', icon: '🌨️', mood: 'snow' },
  80: { label: 'Light showers', icon: '🌦️', nightIcon: '🌧️', mood: 'rain' },
  81: { label: 'Showers', icon: '🌧️', mood: 'rain' },
  82: { label: 'Violent showers', icon: '🌧️', mood: 'rain' },
  85: { label: 'Light snow showers', icon: '🌨️', mood: 'snow' },
  86: { label: 'Heavy snow showers', icon: '❄️', mood: 'snow' },
  95: { label: 'Thunderstorm', icon: '⛈️', mood: 'storm' },
  96: { label: 'Thunderstorm, light hail', icon: '⛈️', mood: 'storm' },
  97: { label: 'Heavy thunderstorm', icon: '⛈️', mood: 'storm' },
  99: { label: 'Thunderstorm, heavy hail', icon: '⛈️', mood: 'storm' },
}

const UNKNOWN: CodeEntry = { label: 'Unknown', icon: '🌡️', mood: 'cloudy' }

export function getCondition(code: number, isDay = true): Condition {
  const { label, icon, nightIcon, mood } = CODES[code] ?? UNKNOWN
  return { label, icon: isDay ? icon : (nightIcon ?? icon), mood }
}
