import { formatPlace } from '../lib/place.ts'
import { formatTemperature, formatWind } from '../lib/units.ts'
import { getVibe } from '../lib/vibes.ts'
import { getCondition } from '../lib/weatherCodes.ts'
import type { Forecast, Location } from '../types/weather.ts'
import styles from './CurrentConditions.module.css'
import { ShareButton } from './ShareButton.tsx'

interface Props {
  location: Location
  forecast: Forecast
}

export function CurrentConditions({ location, forecast }: Props) {
  const { current, units } = forecast
  const { icon, label } = getCondition(current.weatherCode, current.isDay)
  const place = formatPlace(location)

  return (
    <section className={styles.hero} aria-labelledby="place">
      <div>
        <h2 id="place" className={styles.place}>
          {location.name}
        </h2>
        {place && <p>{place}</p>}
      </div>

      <div className={styles.now}>
        <p className={styles.temperature}>{formatTemperature(current.temperature)}</p>
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      </div>
      <p className={styles.condition}>{label}</p>

      <div className={styles.vibe}>
        <p className={styles.sticker}>{getVibe(forecast)}</p>
        <ShareButton place={location.name} forecast={forecast} />
      </div>

      <dl className={styles.details}>
        <div>
          <dt>Feels like</dt>
          <dd>{formatTemperature(current.feelsLike)}</dd>
        </div>
        <div>
          <dt>Humidity</dt>
          <dd>{Math.round(current.humidity)}%</dd>
        </div>
        <div>
          <dt>Wind</dt>
          <dd>{formatWind(current.windSpeed, units)}</dd>
        </div>
      </dl>
    </section>
  )
}
