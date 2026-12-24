import { useRef, useState } from 'react'
import type { Location } from '../types/weather.ts'

const PERMISSION_DENIED = 1

export function useGeolocation(onLocated: (location: Location) => void) {
  const [isLocating, setIsLocating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const request = useRef(0)

  function locate() {
    if (!navigator.geolocation) {
      setError('This browser can’t share your location. Search for your city instead.')
      return
    }

    const id = ++request.current
    setError(null)
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (id !== request.current) return
        setIsLocating(false)
        // Two decimals is about 1 km: enough for weather, and less precise than a home address.
        onLocated({
          name: 'My location',
          latitude: Number(coords.latitude.toFixed(2)),
          longitude: Number(coords.longitude.toFixed(2)),
        })
      },
      ({ code }) => {
        if (id !== request.current) return
        setIsLocating(false)
        setError(
          code === PERMISSION_DENIED
            ? 'Location is blocked for this site. Search for your city instead.'
            : 'Couldn’t find your location. Try again, or search for your city.',
        )
      },
      { timeout: 10_000, maximumAge: 5 * 60 * 1000 },
    )
  }

  /** Ignore a pending answer, for example because the user picked a city meanwhile. */
  function cancel() {
    request.current++
    setIsLocating(false)
    setError(null)
  }

  return { locate, cancel, isLocating, error }
}
