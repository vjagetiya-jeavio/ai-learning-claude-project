import type { RequestHandler } from 'msw'

// Default Open-Meteo responses go here. Tests can override them with server.use().
export const handlers: RequestHandler[] = []
