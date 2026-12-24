import { useQuery } from '@tanstack/react-query'
import { getForecast } from '../api/forecast.ts'
import type { Location, Units } from '../types/weather.ts'

export function useForecast(location: Location | null, units: Units) {
  const latitude = location?.latitude
  const longitude = location?.longitude

  return useQuery({
    queryKey: ['forecast', latitude, longitude, units],
    queryFn: ({ signal }) => getForecast({ latitude: latitude!, longitude: longitude! }, units, signal),
    enabled: location !== null,
    // Switching units keeps the page in place. Switching city must not show the old city's weather.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === latitude && previousQuery?.queryKey[2] === longitude
        ? previous
        : undefined,
  })
}
