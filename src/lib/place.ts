import type { Location } from '../types/weather.ts'

/** Region and country, which tell apart cities that share a name. */
export function formatPlace({ name, region, country }: Location): string {
  return [region === name ? undefined : region, country].filter(Boolean).join(', ')
}
