import { expect, test } from 'vitest'

test('blocks requests that have no mock, so tests never reach the real API', async () => {
  await expect(fetch('https://example.com/')).rejects.toMatchObject({
    cause: { message: expect.stringContaining('[MSW]') },
  })
})
