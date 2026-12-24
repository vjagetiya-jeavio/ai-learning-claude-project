import styles from './App.module.css'

export function App() {
  return (
    <div className={styles.page}>
      <header>
        <h1>Weather Forecast</h1>
      </header>
      <main>
        <p>City search and forecasts are coming next.</p>
      </main>
      <footer className={styles.footer}>
        <a href="https://open-meteo.com/">Weather data by Open-Meteo.com</a>
      </footer>
    </div>
  )
}
