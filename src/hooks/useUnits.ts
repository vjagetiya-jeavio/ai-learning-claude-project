import { useState } from 'react'
import type { Units } from '../types/weather.ts'

const STORAGE_KEY = 'weather-units'

function readUnits(): Units {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'fahrenheit' ? 'fahrenheit' : 'celsius'
  } catch {
    return 'celsius'
  }
}

export function useUnits() {
  const [units, setUnits] = useState(readUnits)

  function changeUnits(next: Units) {
    setUnits(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Storage can be blocked. The switch still works for this visit.
    }
  }

  return [units, changeUnits] as const
}
