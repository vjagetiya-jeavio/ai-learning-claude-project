import { useState } from 'react'
import { getShareText } from '../lib/vibes.ts'
import type { Forecast } from '../types/weather.ts'
import styles from './ShareButton.module.css'

interface Props {
  place: string
  forecast: Forecast
}

export function ShareButton({ place, forecast }: Props) {
  const [message, setMessage] = useState('')

  async function share() {
    const text = getShareText(place, forecast)
    setMessage('')
    try {
      if (navigator.share) {
        await navigator.share({ text })
      } else {
        await navigator.clipboard.writeText(text)
        setMessage('Copied. Drop it in the group chat')
      }
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (error instanceof DOMException && error.name === 'AbortError') return
      setMessage('Couldn’t share that. Try again?')
    }
  }

  return (
    <div className={styles.share}>
      <button type="button" onClick={() => void share()}>
        Share the vibe
      </button>
      <span role="status">{message}</span>
    </div>
  )
}
