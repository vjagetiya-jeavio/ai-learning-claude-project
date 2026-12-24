import { getFit } from '../lib/vibes.ts'
import type { Forecast } from '../types/weather.ts'
import styles from './FitCheck.module.css'

export function FitCheck({ forecast }: { forecast: Forecast }) {
  return (
    <section className={styles.fit} aria-labelledby="fit">
      <h2 id="fit">Fit check</h2>
      <p>What to wear for the next 12 hours</p>
      <ul>
        {getFit(forecast).map(({ icon, label }) => (
          <li key={label}>
            <span aria-hidden="true">{icon}</span> {label}
          </li>
        ))}
      </ul>
    </section>
  )
}
