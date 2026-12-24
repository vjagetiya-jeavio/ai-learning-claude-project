import type { Units } from '../types/weather.ts'
import styles from './UnitSwitch.module.css'

interface Props {
  units: Units
  onChange: (units: Units) => void
}

const OPTIONS = [
  { value: 'celsius', short: '°C', name: 'Celsius' },
  { value: 'fahrenheit', short: '°F', name: 'Fahrenheit' },
] as const

export function UnitSwitch({ units, onChange }: Props) {
  return (
    <div className={styles.switch} role="group" aria-label="Temperature unit">
      {OPTIONS.map(({ value, short, name }) => (
        <button
          key={value}
          type="button"
          aria-label={name}
          aria-pressed={units === value}
          onClick={() => onChange(value)}
        >
          {short}
        </button>
      ))}
    </div>
  )
}
