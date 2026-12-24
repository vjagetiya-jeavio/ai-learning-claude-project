import { expect, test } from 'vitest'
import { ZodError } from 'zod'
import { ApiError } from '../api/client.ts'
import { createQueryClient, shouldRetry } from './queryClient.ts'

test('retries once for network and server errors only', () => {
  expect(shouldRetry(0, new TypeError('Failed to fetch'))).toBe(true)
  expect(shouldRetry(0, new ApiError(503, 'Down'))).toBe(true)
  expect(shouldRetry(1, new ApiError(503, 'Down'))).toBe(false)
  expect(shouldRetry(0, new ApiError(400, 'Bad request'))).toBe(false)
  expect(shouldRetry(0, new ZodError([]))).toBe(false)
})

test('keeps results for ten minutes', () => {
  expect(createQueryClient().getDefaultOptions().queries?.staleTime).toBe(600_000)
})
