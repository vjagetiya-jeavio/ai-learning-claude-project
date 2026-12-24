import { formatTime, formatWeekday } from '../lib/time.ts'
import { formatChance, formatTemperature } from '../lib/units.ts'
import { rateDay } from '../lib/vibes.ts'
import { getCondition } from '../lib/weatherCodes.ts'
import type { DayForecast, Units } from '../types/weather.ts'
import styles from './DailyForecast.module.css'

interface Props {
  days: DayForecast[]
  units: Units
}

export function DailyForecast({ days, units }: Props) {
  return (
    <section className={styles.daily} aria-labelledby="daily">
      <h2 id="daily">7-day forecast</h2>
      <ol>
        {days.map((day, index) => {
          const { icon, label } = getCondition(day.weatherCode)
          const rating = rateDay(day, units)
          return (
            <li key={day.date}>
              <div className={styles.name}>
                <h3>{index === 0 ? 'Today' : formatWeekday(day.date)}</h3>
                <span className={styles.rating} data-rating={rating}>
                  {rating}
                </span>
              </div>
              <p className={styles.condition}>
                <span aria-hidden="true">{icon}</span> {label}
              </p>
              <p className={styles.range}>
                <strong>
                  <span className="visually-hidden">High </span>
                  {formatTemperature(day.high)}
                </strong>{' '}
                <span>
                  <span className="visually-hidden">Low </span>
                  {formatTemperature(day.low)}
                </span>
              </p>
              <p className={styles.extra}>
                <span>Rain {formatChance(day.rainChance)}</span>
                <span>Sunrise {formatTime(day.sunrise)}</span>
                <span>Sunset {formatTime(day.sunset)}</span>
              </p>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
