import { useQuery } from '@tanstack/react-query'
import { searchCities } from '../api/cities.ts'
import { useDebouncedValue } from './useDebouncedValue.ts'

export const MIN_SEARCH_LENGTH = 3

export function useCitySearch(text: string, enabled: boolean) {
  const typed = text.trim()
  const term = useDebouncedValue(typed, 300)
  const longEnough = typed.length >= MIN_SEARCH_LENGTH
  const query = useQuery({
    queryKey: ['cities', term.toLowerCase()],
    queryFn: ({ signal }) => searchCities(term, signal),
    enabled: enabled && longEnough && term.length >= MIN_SEARCH_LENGTH,
  })
  // Results for older text must not be offered while new text is waiting to be searched.
  const settled = longEnough && typed === term

  return {
    cities: settled ? (query.data ?? []) : [],
    isSearching: longEnough && (!settled || query.isFetching),
    isError: settled && query.isError && !query.isFetching,
    isEmpty: settled && query.isSuccess && query.data.length === 0,
    retry: () => void query.refetch(),
  }
}
