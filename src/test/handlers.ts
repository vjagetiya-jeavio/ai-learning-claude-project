import { http, HttpResponse } from 'msw'
import { cityResponse, FORECAST_URL, forecastResponse, SEARCH_URL } from './fixtures.ts'

// Default Open-Meteo responses. Tests can override them with server.use().
export const handlers = [
  http.get(FORECAST_URL, ({ request }) => {
    const units = new URL(request.url).searchParams.get('temperature_unit')
    return HttpResponse.json(forecastResponse({ temperature: units === 'fahrenheit' ? 70.5 : 21.4 }))
  }),
  http.get(SEARCH_URL, () => HttpResponse.json(cityResponse)),
]
