import type { Units } from '../types/weather.ts'

export function formatTemperature(value: number): string {
  // Adding 0 turns -0 into 0.
  return `${Math.round(value) + 0}°`
}

export function formatWind(speed: number, units: Units): string {
  return `${Math.round(speed)} ${units === 'celsius' ? 'km/h' : 'mph'}`
}

export function formatChance(chance: number | null): string {
  return chance === null ? 'No data' : `${Math.round(chance)}%`
}

/** For comparing against thresholds only. Displayed values come from the API. */
export function toCelsius(value: number, units: Units): number {
  return units === 'celsius' ? value : ((value - 32) * 5) / 9
}

export function toKmh(speed: number, units: Units): number {
  return units === 'celsius' ? speed : speed * 1.609344
}
