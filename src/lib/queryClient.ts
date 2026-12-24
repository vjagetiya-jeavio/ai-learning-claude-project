import { QueryClient } from '@tanstack/react-query'
import { ZodError } from 'zod'
import { ApiError } from '../api/client.ts'

const TEN_MINUTES = 10 * 60 * 1000

/** Retry once, unless the same request is sure to fail the same way. */
export function shouldRetry(failureCount: number, error: Error): boolean {
  if (error instanceof ZodError) return false
  if (error instanceof ApiError && error.status < 500) return false
  return failureCount < 1
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: TEN_MINUTES,
        gcTime: TEN_MINUTES,
        refetchOnWindowFocus: false,
        retry: shouldRetry,
      },
    },
  })
}
