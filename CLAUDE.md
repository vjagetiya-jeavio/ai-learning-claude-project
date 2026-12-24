# Weather Forecast App

A web app that shows current weather and forecasts for any city. It runs entirely
in the browser: there is no backend, no database, and no API key.

**Status:** steps 1 to 6 of "Build order" are done. Update this file whenever a step is
finished or a command, folder, or decision below changes.

## Version 1 scope

- Search for a city and pick from matching results (show region and country, since names repeat)
- "Use my location" through the browser's Geolocation API
- Current weather: temperature, feels-like, condition, humidity, wind
- Next 24 hours, hour by hour: temperature, condition, chance of rain
- 7-day forecast: high, low, condition, chance of rain, sunrise and sunset
- °C / °F switch, remembered in `localStorage`
- Gen Z style extras: a vibe line, a "Fit check" (what to wear), W / Mid / L day ratings,
  page colours that follow the weather, and a "Share the vibe" button

Out of scope until asked for: accounts, saved cities, charts, maps, alerts, push notifications.

## Stack

- React + TypeScript (strict) + Vite, npm, Node 22.12 or later
- TanStack Query for fetching and caching; React state for everything else
- Zod to validate API responses
- CSS Modules, with colours and spacing as CSS variables in `src/index.css`
- Vitest, React Testing Library, and MSW for tests; Oxlint for linting

Ask before adding any other runtime dependency.

## Commands

- `npm run dev`: start the dev server
- `npm run build`: type-check, then build
- `npm run preview`: serve the production build
- `npm run build:file`: build, then pack the app into `dist/weather-app.html`, which opens without a server
- `npm run lint`: run Oxlint
- `npm test`: run all tests once (`vitest run`)
- `npm run test:watch`: run tests in watch mode
- `npm run test:coverage`: run tests with coverage; fails below 90%

Before calling a task done, run `npm run lint`, `npm test`, and `npm run build`.

After every change to the app, give the user a running copy to try without being asked: run
`npm run build:file`, open the result in a browser to check it, and send them the file.

## Structure

```
src/
  api/         Open-Meteo calls, Zod schemas, mapping to app types
  components/  UI components, each with its CSS Module and test
  hooks/       useForecast, useCitySearch, useGeolocation, useUnits
  lib/         pure helpers: weather codes, themes, vibes, units, times
  types/       app types such as Location and Forecast
  test/        test setup, MSW handlers, API fixtures
```

- Components never call `fetch`. The path is component → hook → `src/api`.
- Convert API responses to app types in `src/api`, so Open-Meteo field names
  such as `temperature_2m` never reach a component.

## Weather data: Open-Meteo

- Forecast: `https://api.open-meteo.com/v1/forecast` ([docs](https://open-meteo.com/en/docs))
- City search: `https://geocoding-api.open-meteo.com/v1/search` ([docs](https://open-meteo.com/en/docs/geocoding-api))

Rules that are easy to get wrong:

- Always send `timezone=auto`. Daily data requires a timezone, and the default is GMT.
- Returned times are local to the forecast location and carry no offset
  (`2026-07-01T14:00`). Do not pass them to `new Date()`, which reads them in the
  viewer's timezone. Format them from the string, and find "now" from `current.time`.
- Hourly data starts at midnight, not now. Slice from the current hour, and request
  enough days for a full 24 hours.
- Get °C or °F (and km/h or mph) from the API through `temperature_unit` and `wind_speed_unit`, and
  include the unit in the query key. Do not convert values in components.
- `weather_code` is a WMO code. Keep one code-to-label-and-icon map in
  `src/lib/weatherCodes.ts`, with a fallback for unknown codes. Use `is_day` for
  day and night icons.
- City search needs at least 2 characters, and 2 characters only match exact names.
  Search from 3 characters, debounced by 300 ms. Treat a missing `results` as no matches.
- There is no reverse geocoding. Label a geolocated forecast "My location".
- Invalid requests return HTTP 400 with `{ "error": true, "reason": "..." }`.
- The free tier is for non-commercial use, with under 10,000 calls a day. Cache
  forecasts for 10 minutes and do not poll. Ads, subscriptions, or commercial use
  need a paid plan, whose key must stay on a server.
- Show a "Weather data by Open-Meteo.com" link to https://open-meteo.com/ next to
  the forecast. The CC BY 4.0 licence requires it.

## UI and accessibility

- Voice: playful Gen Z slang for vibe lines, labels, and nudges. Weather facts, errors, and
  safety advice stay plain. Storms and extreme temperatures get advice before the joke.
- Page colours come from the `data-theme` blocks in `src/index.css`, chosen by `src/lib/theme.ts`.
  Keep text contrast at 4.5:1 or better in every theme.
- Design for a 360 px wide phone first, then widen.
- Every data view handles four states: loading, error with a retry button, empty, and loaded.
- If location access is denied or fails, explain it and keep city search usable.
- Ask for location only after the user clicks the button, never on page load.
- Everything works by keyboard. City search follows the ARIA combobox pattern.
- Icons need a text label, and colour is never the only signal.

## Code conventions

- Function components and named exports. No `any`; use `unknown` and narrow it.
- Files: `PascalCase.tsx` for components, `camelCase.ts` for everything else.
- Keep logic out of JSX: put it in `lib/` as pure functions and test it there.

## Testing

- Tests never call the real API. Use MSW with fixtures in `src/test/`.
  MSW 3 renamed `onUnhandledRequest` to `onUnhandledFrame`; older examples no longer type-check.
- Always cover: weather code mapping, time formatting for a city in another timezone,
  the 24-hour slice late in the evening, no search results, API failure, and denied location.
- Test what the user sees, using roles and labels rather than class names.

## Working agreement

- Build one step at a time. Changes that need a review label wait for the reviewer.
- Ask when a requirement is unclear instead of guessing at product behaviour.
- This repository is public. Never commit keys, `.env` files, or personal data.

## Branches and pull requests

- `main` is the stable branch. `develop` branches from `main` and collects finished features.
- Always pull the latest `develop` before creating a feature branch, then branch from it:

  ```
  git switch develop
  git pull --ff-only origin develop
  git switch -c feature/<feature-name>
  ```

  If the pull fails, stop and fix that first. Never branch from an outdated `develop`.
- Name the branch in lowercase with hyphens, such as `feature/city-search`.
- Push the feature branch and open its pull request into `develop`, never into `main`.
- Never commit or push directly to `main` or `develop`.
- Keep each pull request to one feature.

### Auto-merge and review labels

`.github/workflows/pull-request.yml` merges a pull request into `develop` by itself once
lint, tests, and build pass. Some changes also wait until a reviewer adds a label:

| Label | Needed when the pull request |
| --- | --- |
| `ui` | changes what people see: components, styles, `index.html`, `public/`, or the theme, vibe, and weather label files in `src/lib/` |
| `external-api` | adds a network call or an external URL to app code |
| `restructure` | moves or deletes 5 or more app files, changes 20 or more, adds a folder under `src/`, or edits these merge rules |
| `claude-config` | changes a `CLAUDE.md`, a skill, or anything under `.claude/` |

- The label is the reviewer's sign-off. Claude must never add one, even to unblock its own
  pull request. Say in the pull request which labels it needs and why.
- Open a pull request as a draft if it should not merge yet.
- Pull requests that change `.github/workflows/` are always merged by hand.
- The rules live in `scripts/guardrails.mjs`. Change its tests and this table with it.

## Build order

1. Scaffold with Vite's `react-ts` template; add tests, linting, and the folders above
2. API layer: schemas, types, forecast and city search functions, with tests
3. City search and current weather
4. 24-hour and 7-day forecasts
5. Use my location, and the °C / °F switch
6. Responsive layout, accessibility pass, and error states
7. Deployment as a static site (host not chosen yet)
