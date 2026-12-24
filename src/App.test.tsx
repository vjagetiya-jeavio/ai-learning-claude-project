import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { App } from './App.tsx'
import { createQueryClient } from './lib/queryClient.ts'
import { FORECAST_URL, forecastResponse, SEARCH_URL } from './test/fixtures.ts'
import { server } from './test/server.ts'

function renderApp() {
  const client = createQueryClient()
  client.setDefaultOptions({ queries: { ...client.getDefaultOptions().queries, retry: false } })
  const user = userEvent.setup()
  const view = render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  )
  return { user, ...view }
}

const searchBox = () => screen.getByRole('combobox', { name: 'Search for a city' })
const cityHeading = (name: string) => screen.findByRole('heading', { level: 2, name })

test('starts with a welcome and the required data credit', () => {
  renderApp()
  expect(screen.getByRole('heading', { name: /sky’s vibe/i })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Weather data by Open-Meteo.com' })).toHaveAttribute(
    'href',
    'https://open-meteo.com/',
  )
})

describe('city search', () => {
  test('tells apart cities with the same name and shows the chosen one', async () => {
    const { user } = renderApp()
    await user.type(searchBox(), 'Paris')
    await user.click(await screen.findByRole('option', { name: /Texas, United States/ }))

    expect(await cityHeading('Paris')).toBeVisible()
    expect(screen.getByText('Texas, United States')).toBeVisible()
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  test('works with the keyboard alone', async () => {
    const { user } = renderApp()
    await user.type(searchBox(), 'Paris')
    const options = await screen.findAllByRole('option')

    await user.keyboard('{ArrowUp}')
    expect(options[1]).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{ArrowDown}')
    expect(options[0]).toHaveAttribute('aria-selected', 'true')
    expect(searchBox()).toHaveAttribute('aria-activedescendant', options[0].id)
    await user.keyboard('{Enter}')

    expect(await cityHeading('Paris')).toBeVisible()
    expect(screen.getByText('Île-de-France, France')).toBeVisible()
  })

  test('closes on Escape, reopens with an arrow key, and closes on leaving', async () => {
    const { user } = renderApp()
    await user.type(searchBox(), 'Paris')
    await screen.findByRole('listbox')

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    await user.keyboard('{ArrowDown}')
    expect(await screen.findByRole('listbox')).toBeVisible()
    await user.tab()
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  test('sends one request once typing stops, and none for short text', async () => {
    const terms: (string | null)[] = []
    server.use(
      http.get(SEARCH_URL, ({ request }) => {
        terms.push(new URL(request.url).searchParams.get('name'))
        return HttpResponse.json({ results: [] })
      }),
    )
    const { user } = renderApp()
    await user.type(searchBox(), 'Pa')
    expect(screen.getByText('Keep typing…')).toBeVisible()
    await user.type(searchBox(), 'ris')
    await screen.findByText(/no cities found for “Paris”/i)
    expect(terms).toEqual(['Paris'])
  })

  test('offers a retry when search fails', async () => {
    server.use(http.get(SEARCH_URL, () => HttpResponse.error(), { once: true }))
    const { user } = renderApp()
    await user.type(searchBox(), 'Paris')
    await user.click(await screen.findByRole('button', { name: 'Search again' }))
    expect(await screen.findAllByRole('option')).toHaveLength(2)
  })
})

describe('forecast', () => {
  test('shows current weather, vibe, fit, 24 hours and 7 days', async () => {
    const { user, container } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Tokyo' }))

    const now = await screen.findByRole('region', { name: 'Tokyo' })
    expect(within(now).getByText('21°')).toBeVisible()
    expect(within(now).getByText('Clear sky')).toBeVisible()
    expect(within(now).getByText('56%')).toBeVisible()
    expect(within(now).getByText('12 km/h')).toBeVisible()
    expect(within(now).getByText(/touch grass/i)).toBeVisible()
    expect(within(screen.getByRole('region', { name: 'Fit check' })).getByText(/hoodie/i)).toBeVisible()

    const hours = within(screen.getByRole('region', { name: 'Next 24 hours' })).getAllByRole('listitem')
    expect(hours).toHaveLength(24)
    expect(hours[0]).toHaveTextContent('2 PM')
    expect(hours[1]).toHaveTextContent('3 PM')

    const days = within(screen.getByRole('region', { name: '7-day forecast' })).getAllByRole('listitem')
    expect(days).toHaveLength(7)
    expect(days[0]).toHaveTextContent(/Today.*W day.*High 24°.*Low 11°.*Rain 0%.*Sunrise 5:47 AM.*Sunset 9:58 PM/)
    expect(days[1]).toHaveTextContent('Thursday')
    expect(days[6]).toHaveTextContent('Rain No data')
    expect(container.querySelector('[data-theme]')).toHaveAttribute('data-theme', 'clear')
  })

  test('changes theme with the weather', async () => {
    server.use(http.get(FORECAST_URL, () => HttpResponse.json(forecastResponse({ weatherCode: 95 }))))
    const { user, container } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Mumbai' }))
    expect(await screen.findByText(/stay inside/i)).toBeVisible()
    expect(container.querySelector('[data-theme]')).toHaveAttribute('data-theme', 'storm')
  })

  test('recovers from a failure with the retry button', async () => {
    server.use(http.get(FORECAST_URL, () => new HttpResponse(null, { status: 503 }), { once: true }))
    const { user } = renderApp()
    await user.click(screen.getByRole('button', { name: 'London' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('The forecast didn’t load')
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await cityHeading('London')).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('explains when the weather service has hit its request limit', async () => {
    server.use(
      http.get(FORECAST_URL, () =>
        HttpResponse.json({ error: true, reason: 'Daily API request limit exceeded.' }, { status: 429 }),
      ),
    )
    const { user } = renderApp()
    await user.click(screen.getByRole('button', { name: 'London' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/request limit/i)
  })

  test('never shows the old city’s weather under a new city', async () => {
    const { user } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Tokyo' }))
    await cityHeading('Tokyo')
    server.use(
      http.get(FORECAST_URL, async () => {
        await delay(50)
        return HttpResponse.json(forecastResponse({ temperature: 3 }))
      }),
    )
    await user.type(searchBox(), 'Paris')
    await user.click((await screen.findAllByRole('option'))[0])

    expect(screen.getByText('Reading the sky over Paris…')).toBeVisible()
    expect(screen.queryByText('21°')).not.toBeInTheDocument()
    expect(await screen.findByText('3°')).toBeVisible()
  })
})

describe('units', () => {
  test('switches to Fahrenheit and remembers it', async () => {
    const { user, unmount } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Tokyo' }))
    await cityHeading('Tokyo')
    await user.click(screen.getByRole('button', { name: 'Fahrenheit' }))
    // The page stays put while the new numbers load.
    expect(screen.getByRole('region', { name: 'Tokyo' })).toBeVisible()
    expect(await screen.findByText('71°')).toBeVisible()
    expect(screen.getByText('12 mph')).toBeVisible()

    unmount()
    renderApp()
    expect(screen.getByRole('button', { name: 'Fahrenheit' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('still works when storage is blocked', async () => {
    const blocked = () => {
      throw new DOMException('Blocked', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
    const { user } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Fahrenheit' }))
    expect(screen.getByRole('button', { name: 'Fahrenheit' })).toHaveAttribute('aria-pressed', 'true')
    vi.restoreAllMocks()
  })
})

describe('my location', () => {
  type Success = (position: { coords: { latitude: number; longitude: number } }) => void
  type Failure = (error: { code: number }) => void

  function stubGeolocation(answer: (success: Success, failure: Failure) => void) {
    const getCurrentPosition = vi.fn(answer)
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition } })
    return getCurrentPosition
  }

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'geolocation')
  })

  const locateButton = () => screen.getByRole('button', { name: 'Use my location' })

  test('asks only after a click, and sends a rounded position', async () => {
    let sent = ''
    server.use(
      http.get(FORECAST_URL, ({ request }) => {
        sent = new URL(request.url).search
        return HttpResponse.json(forecastResponse())
      }),
    )
    const ask = stubGeolocation((success) => success({ coords: { latitude: 23.02251, longitude: 72.57136 } }))
    const { user } = renderApp()
    expect(ask).not.toHaveBeenCalled()

    await user.click(locateButton())
    expect(await cityHeading('My location')).toBeVisible()
    expect(sent).toContain('latitude=23.02&longitude=72.57')
  })

  test.each([
    [1, /location is blocked/i],
    [3, /couldn’t find your location/i],
  ])('explains error %i and keeps search usable', async (code, message) => {
    stubGeolocation((_, failure) => failure({ code }))
    const { user } = renderApp()
    await user.click(locateButton())
    expect(screen.getByRole('alert')).toHaveTextContent(message)

    await user.type(searchBox(), 'Paris')
    await user.click((await screen.findAllByRole('option'))[0])
    expect(await cityHeading('Paris')).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('explains when the browser has no location support', async () => {
    const { user } = renderApp()
    await user.click(locateButton())
    expect(screen.getByRole('alert')).toHaveTextContent(/can’t share your location/i)
  })

  test.each(['success', 'failure'])('ignores a late %s after the user picks a city', async (outcome) => {
    let answer = () => {}
    stubGeolocation((success, failure) => {
      answer = () =>
        outcome === 'success' ? success({ coords: { latitude: 1, longitude: 2 } }) : failure({ code: 3 })
    })
    const { user } = renderApp()
    await user.click(locateButton())
    expect(screen.getByRole('button', { name: 'Finding you…' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Tokyo' }))
    await cityHeading('Tokyo')
    answer()
    await waitFor(() => expect(locateButton()).toBeEnabled())
    expect(screen.getByRole('heading', { name: 'Tokyo' })).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
