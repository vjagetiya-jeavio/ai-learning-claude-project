import { describe, expect, it } from 'vitest'
import { CHANGED_FILES_LIMIT, MOVED_FILES_LIMIT, requiredLabels } from './guardrails.mjs'

const FOLDERS = ['api', 'components', 'hooks', 'lib', 'test', 'types']
const file = (path, ...addedLines) => ({ status: 'M', path, addedLines })
const labelsFor = (...files) => requiredLabels(files, FOLDERS).map(({ label }) => label)
const many = (count, make) => Array.from({ length: count }, (_, i) => make(i))

describe('requiredLabels', () => {
  it('asks for nothing on docs, tests and plain logic', () => {
    expect(
      labelsFor(
        file('README.md', 'See https://example.com'),
        file('src/App.test.tsx', "fetch('https://example.com')"),
        file('src/lib/time.ts', 'export const x = 1'),
      ),
    ).toEqual([])
  })

  it.each(['src/components/New.tsx', 'src/index.css', 'src/App.tsx', 'index.html', 'public/favicon.svg', 'src/lib/theme.ts'])(
    'asks for ui when %s changes',
    (path) => expect(labelsFor(file(path, 'x'))).toEqual(['ui']),
  )

  it('asks for ui when a component moves out of the UI files', () => {
    expect(labelsFor({ status: 'R', path: 'docs/old.txt', oldPath: 'src/Old.tsx', addedLines: [] })).toEqual(['ui'])
  })

  it.each([
    "const URL = 'https://air-quality-api.open-meteo.com/v1/air-quality'",
    'const response = await fetch(url)',
    'await window.fetch(url)',
    "new WebSocket('wss://example.com')",
  ])('asks for external-api on: %s', (line) => {
    expect(labelsFor(file('src/api/air.ts', line))).toEqual(['external-api'])
  })

  it.each([
    '// See https://open-meteo.com/en/docs',
    'retry: () => void query.refetch(),',
    "const base = 'http://localhost:5173'",
  ])('does not ask for external-api on: %s', (line) => {
    expect(labelsFor(file('src/hooks/useX.ts', line))).toEqual([])
  })

  it('treats a page link as UI, not as an API call', () => {
    expect(labelsFor(file('src/App.tsx', '<a href="https://open-meteo.com/">Source</a>'))).toEqual(['ui'])
  })

  it('still sees an API call on the same line as a page link', () => {
    expect(labelsFor(file('src/App.tsx', '<a href="https://a.com/" onClick={() => fetch(url)}>x</a>'))).toEqual([
      'ui',
      'external-api',
    ])
  })

  it('asks for restructure once enough app files move or are deleted', () => {
    const moved = many(MOVED_FILES_LIMIT, (i) => ({
      status: 'R',
      path: `src/lib/new${i}.ts`,
      oldPath: `src/hooks/old${i}.ts`,
      addedLines: [],
    }))
    expect(labelsFor(...moved)).toEqual(['restructure'])
    expect(labelsFor(...moved.slice(1))).toEqual([])
  })

  it('asks for restructure once enough app files change', () => {
    const changed = many(CHANGED_FILES_LIMIT, (i) => file(`src/lib/f${i}.ts`, 'x'))
    expect(labelsFor(...changed)).toEqual(['restructure'])
    expect(labelsFor(...changed.slice(1))).toEqual([])
  })

  it.each(['CLAUDE.md', 'docs/CLAUDE.md', '.claude/skills/deploy/SKILL.md', '.claude/settings.json', 'skills/deploy/run.sh'])(
    'asks for claude-config when %s changes',
    (path) => expect(labelsFor(file(path, 'x'))).toEqual(['claude-config']),
  )

  it('asks for claude-config when a skill is deleted', () => {
    expect(labelsFor({ status: 'D', path: '.claude/skills/deploy/SKILL.md', addedLines: [] })).toEqual(['claude-config'])
  })

  it.each(['src/store/state.ts', '.github/workflows/pull-request.yml', 'scripts/guardrails.mjs'])(
    'asks for restructure when %s changes',
    (path) => expect(labelsFor(file(path, 'x'))).toEqual(['restructure']),
  )
})
