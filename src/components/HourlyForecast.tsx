import { formatHour } from '../lib/time.ts'
import { formatChance, formatTemperature } from '../lib/units.ts'
import { getCondition } from '../lib/weatherCodes.ts'
import type { HourForecast } from '../types/weather.ts'
import styles from './HourlyForecast.module.css'

export function HourlyForecast({ hours }: { hours: HourForecast[] }) {
  return (
    <section className={styles.hourly} aria-labelledby="hourly">
      <h2 id="hourly">Next 24 hours</h2>
      {/* Focusable so the keyboard can scroll it. */}
      <div className={styles.scroller} role="group" aria-labelledby="hourly" tabIndex={0}>
        <ol>
          {hours.map((hour) => {
            const { icon, label } = getCondition(hour.weatherCode, hour.isDay)
            return (
              <li key={hour.time}>
                <span className={styles.time}>{formatHour(hour.time)}</span>
                <span className={styles.icon} aria-hidden="true">
                  {icon}
                </span>
                <strong>{formatTemperature(hour.temperature)}</strong>
                <span className={styles.condition}>{label}</span>
                <span className={styles.rain}>Rain {formatChance(hour.rainChance)}</span>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
