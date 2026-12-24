import { z } from 'zod'

const errorSchema = z.object({ reason: z.string() })

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function getJson<T>(
  url: string,
  params: Record<string, string>,
  schema: z.ZodType<T>,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`${url}?${new URLSearchParams(params)}`, { signal })

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null)
    const parsed = errorSchema.safeParse(body)
    throw new ApiError(
      response.status,
      parsed.success ? parsed.data.reason : `Request failed with status ${response.status}`,
    )
  }

  return schema.parse(await response.json())
}
