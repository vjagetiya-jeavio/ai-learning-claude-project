import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { makeForecast } from '../test/fixtures.ts'
import { ShareButton } from './ShareButton.tsx'

afterEach(() => {
  Reflect.deleteProperty(navigator, 'share')
  vi.restoreAllMocks()
})

function stubShare(share: () => Promise<void>) {
  const mock = vi.fn(share)
  Object.defineProperty(navigator, 'share', { configurable: true, value: mock })
  return mock
}

async function clickShare() {
  const user = userEvent.setup()
  render(<ShareButton place="Paris" forecast={makeForecast()} />)
  await user.click(screen.getByRole('button', { name: 'Share the vibe' }))
}

test('opens the share sheet where the device has one', async () => {
  const share = stubShare(() => Promise.resolve())
  await clickShare()
  expect(share).toHaveBeenCalledWith({ text: expect.stringContaining('Paris: 20°C') })
  expect(screen.getByRole('status')).toBeEmptyDOMElement()
})

test('copies the text everywhere else', async () => {
  await clickShare()
  expect(await screen.findByText(/copied/i)).toBeVisible()
  expect(await navigator.clipboard.readText()).toContain('Paris: 20°C')
})

test('says nothing when the user closes the share sheet', async () => {
  stubShare(() => Promise.reject(new DOMException('Closed', 'AbortError')))
  await clickShare()
  expect(screen.getByRole('status')).toBeEmptyDOMElement()
})

test('says so when sharing fails', async () => {
  stubShare(() => Promise.reject(new Error('Nope')))
  await clickShare()
  expect(await screen.findByText(/couldn’t share/i)).toBeVisible()
})
