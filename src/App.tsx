import { useState } from 'react'
import { ApiError } from './api/client.ts'
import styles from './App.module.css'
import { CitySearch } from './components/CitySearch.tsx'
import { CurrentConditions } from './components/CurrentConditions.tsx'
import { DailyForecast } from './components/DailyForecast.tsx'
import { FitCheck } from './components/FitCheck.tsx'
import { HourlyForecast } from './components/HourlyForecast.tsx'
import { UnitSwitch } from './components/UnitSwitch.tsx'
import { useForecast } from './hooks/useForecast.ts'
import { useGeolocation } from './hooks/useGeolocation.ts'
import { useUnits } from './hooks/useUnits.ts'
import { getTheme } from './lib/theme.ts'
import type { Location } from './types/weather.ts'

const STARTER_CITIES: Location[] = [
  { name: 'Mumbai', country: 'India', latitude: 19.07, longitude: 72.88 },
  { name: 'Tokyo', country: 'Japan', latitude: 35.69, longitude: 139.69 },
  { name: 'London', country: 'United Kingdom', latitude: 51.51, longitude: -0.13 },
  { name: 'New York', country: 'United States', latitude: 40.71, longitude: -74.01 },
]

export function App() {
  const [location, setLocation] = useState<Location | null>(null)
  const [units, setUnits] = useUnits()
  const { data: forecast, error, isError, isFetching, refetch } = useForecast(location, units)
  const geolocation = useGeolocation(setLocation)

  function selectCity(city: Location) {
    geolocation.cancel()
    setLocation(city)
  }

  return (
    <div className={styles.page} data-theme={getTheme(forecast)}>
      <div className={styles.content}>
        <header className={styles.header}>
          <h1>Weather Forecast</h1>
          <UnitSwitch units={units} onChange={setUnits} />
        </header>

        <div className={styles.controls}>
          <CitySearch onSelect={selectCity} />
          <button type="button" onClick={geolocation.locate} disabled={geolocation.isLocating}>
            {geolocation.isLocating ? 'Finding you…' : 'Use my location'}
          </button>
        </div>
        {geolocation.error && <p role="alert">{geolocation.error}</p>}

        <main className={styles.main} aria-busy={isFetching}>
          {!location && (
            <section className={styles.welcome}>
              <h2>What’s the sky’s vibe today?</h2>
              <p>Search for your city, or start with one of these.</p>
              <ul>
                {STARTER_CITIES.map((city) => (
                  <li key={city.name}>
                    <button type="button" onClick={() => selectCity(city)}>
                      {city.name}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {location && isFetching && !forecast && (
            <p className={styles.message} role="status">
              Reading the sky over {location.name}…
            </p>
          )}

          {location && isError && !isFetching && (
            <div className={styles.message} role="alert">
              <h2>The forecast didn’t load</h2>
              <p>
                {error instanceof ApiError && error.status === 429
                  ? 'The free weather service has hit its request limit. Try again later.'
                  : 'Check your connection, then try again.'}
              </p>
              <button type="button" onClick={() => void refetch()}>
                Try again
              </button>
            </div>
          )}

          {location && forecast && (
            <>
              <CurrentConditions location={location} forecast={forecast} />
              <FitCheck forecast={forecast} />
              <HourlyForecast hours={forecast.hours} />
              <DailyForecast days={forecast.days} units={forecast.units} />
            </>
          )}
        </main>

        <footer className={styles.footer}>
          <a href="https://open-meteo.com/">Weather data by Open-Meteo.com</a>
        </footer>
      </div>
    </div>
  )
}
