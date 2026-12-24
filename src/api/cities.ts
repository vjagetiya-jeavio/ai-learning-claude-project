import { z } from 'zod'
import type { CityResult } from '../types/weather.ts'
import { getJson } from './client.ts'

const SEARCH_URL = 'https://geocoding-api.open-meteo.com/v1/search'

const searchSchema = z.object({
  // Left out when nothing matches.
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        admin1: z.string().optional(),
        country: z.string().optional(),
      }),
    )
    .default([]),
})

export async function searchCities(name: string, signal?: AbortSignal): Promise<CityResult[]> {
  const { results } = await getJson(SEARCH_URL, { name, count: '6', language: 'en' }, searchSchema, signal)

  return results.map(({ admin1, ...city }) => ({ ...city, region: admin1 }))
}
