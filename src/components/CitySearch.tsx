import { useId, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { MIN_SEARCH_LENGTH, useCitySearch } from '../hooks/useCitySearch.ts'
import { formatPlace } from '../lib/place.ts'
import type { CityResult, Location } from '../types/weather.ts'
import styles from './CitySearch.module.css'

interface Props {
  onSelect: (location: Location) => void
}

export function CitySearch({ onSelect }: Props) {
  const id = useId()
  const [text, setText] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const { cities, isSearching, isError, isEmpty, retry } = useCitySearch(text, isOpen)
  const showList = isOpen && cities.length > 0

  function select(city: CityResult) {
    setText(city.name)
    close()
    onSelect(city)
  }

  function close() {
    setIsOpen(false)
    setActiveIndex(-1)
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      close()
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setIsOpen(true)
      if (cities.length === 0) return
      const step = event.key === 'ArrowDown' ? 1 : -1
      const start = activeIndex === -1 && step === -1 ? 0 : activeIndex
      setActiveIndex((start + step + cities.length) % cities.length)
    } else if (event.key === 'Enter' && showList) {
      event.preventDefault()
      select(cities[Math.max(activeIndex, 0)])
    }
  }

  return (
    <div
      className={styles.search}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
    >
      <label className={styles.label} htmlFor={`${id}-input`}>
        Search for a city
      </label>
      <input
        id={`${id}-input`}
        className={styles.input}
        type="text"
        role="combobox"
        autoComplete="off"
        placeholder="Where to?"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={`${id}-list`}
        aria-activedescendant={showList && activeIndex >= 0 ? `${id}-${activeIndex}` : undefined}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setIsOpen(true)
          setActiveIndex(-1)
        }}
        onKeyDown={handleKeyDown}
      />

      <ul id={`${id}-list`} className={styles.list} role="listbox" aria-label="Cities" hidden={!showList}>
        {showList &&
          cities.map((city, index) => (
            <li
              key={city.id}
              id={`${id}-${index}`}
              className={styles.option}
              role="option"
              aria-selected={index === activeIndex}
              // Keeps focus in the input, so blur does not close the list before the click.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(city)}
            >
              <strong>{city.name}</strong> <span>{formatPlace(city)}</span>
            </li>
          ))}
      </ul>

      <div className={styles.status} role="status">
        {isOpen && isSearching && 'Searching…'}
        {isOpen && isEmpty && `No cities found for “${text.trim()}”. Check the spelling?`}
        {isOpen && isError && 'City search didn’t load.'}
        {isOpen && text.trim().length > 0 && text.trim().length < MIN_SEARCH_LENGTH && 'Keep typing…'}
      </div>
      {isOpen && isError && (
        <button type="button" onClick={retry}>
          Search again
        </button>
      )}
    </div>
  )
}
