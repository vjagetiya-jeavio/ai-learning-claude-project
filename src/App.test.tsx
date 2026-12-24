import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { App } from './App.tsx'

test('shows the app title and the required data credit', () => {
  render(<App />)

  expect(screen.getByRole('heading', { name: 'Weather Forecast' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Weather data by Open-Meteo.com' })).toHaveAttribute(
    'href',
    'https://open-meteo.com/',
  )
})
