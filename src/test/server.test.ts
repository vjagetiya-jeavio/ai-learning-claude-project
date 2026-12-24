import { expect, test } from 'vitest'

test('blocks requests that have no mock, so tests never reach the real API', async () => {
  await expect(fetch('https://api.open-meteo.com/v1/forecast')).rejects.toThrow()
})
