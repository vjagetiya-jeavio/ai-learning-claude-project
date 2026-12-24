// Decides which review labels a pull request needs before it can merge.
// Usage: node scripts/guardrails.mjs <base-ref> <head-ref>
// Reads the pull request's current labels from PR_LABELS, one per line.
import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

/** Moving or deleting this many app files counts as a major restructure. */
export const MOVED_FILES_LIMIT = 5
/** So does touching this many app files in one pull request. */
export const CHANGED_FILES_LIMIT = 20

const TEST_FILE = /\.test\.[jt]sx?$|^src\/test\//
const UI_FILE = /^(src\/.*\.(css|tsx)|index\.html|public\/.*|src\/lib\/(theme|vibes|weatherCodes)\.ts)$/
const CODE_FILE = /^(src\/.*\.(ts|tsx|js|jsx|css)|index\.html|public\/.*\.(js|css|html))$/
/** CLAUDE.md files, skills, and everything else under .claude/, in any folder. */
const CLAUDE_FILE = /(^|\/)(claude(\.local)?\.md|skill\.md|\.claude\/.*|skills\/.*)$/i
const GUARDRAIL_FILE = /^(\.github\/|scripts\/guardrails)/

const COMMENT_LINE = /^\s*(\/\/|\/?\*|<!--)/
const NETWORK_CALL = /(?<!\w)fetch\(|\baxios\b|\bsendBeacon\(|new (XMLHttpRequest|WebSocket|EventSource)\b/
const EXTERNAL_URL = /(?:https?|wss?):\/\/(?!localhost\b|127\.0\.0\.1\b|www\.w3\.org\/)/
const PAGE_LINK = /<a\b[^>]*?\bhref=(["'])[^"']*\1/g

const isAppFile = (path) => path.startsWith('src/') && !TEST_FILE.test(path)
const sourceFolder = (path) => /^src\/([^/]+)\//.exec(path)?.[1]

function callsExternalApi({ path, addedLines }) {
  if (!CODE_FILE.test(path) || TEST_FILE.test(path)) return false
  return addedLines.some((line) => {
    if (COMMENT_LINE.test(line)) return false
    const code = line.replace(PAGE_LINK, '')
    return NETWORK_CALL.test(code) || EXTERNAL_URL.test(code)
  })
}

function restructureReasons(files, existingFolders) {
  const reasons = []
  const appFiles = files.filter(({ path, oldPath }) => isAppFile(path) || isAppFile(oldPath ?? ''))
  const moved = appFiles.filter(({ status }) => status === 'R' || status === 'D')
  if (moved.length >= MOVED_FILES_LIMIT) reasons.push(`${moved.length} app files moved or deleted`)
  if (appFiles.length >= CHANGED_FILES_LIMIT) reasons.push(`${appFiles.length} app files changed`)

  const newFolders = new Set(
    files
      .filter(({ status }) => status !== 'D')
      .map(({ path }) => sourceFolder(path))
      .filter((folder) => folder && !existingFolders.includes(folder)),
  )
  for (const folder of newFolders) reasons.push(`new folder src/${folder}/`)

  for (const { path, oldPath } of files) {
    if (GUARDRAIL_FILE.test(path) || GUARDRAIL_FILE.test(oldPath ?? '')) {
      reasons.push(`merge rules changed: ${path}`)
    }
  }
  return reasons
}

/**
 * @param {{ status: string, path: string, oldPath?: string, addedLines: string[] }[]} files
 * @param {string[]} existingFolders folders directly under src/ before the change
 * @returns {{ label: string, reasons: string[] }[]}
 */
export function requiredLabels(files, existingFolders) {
  const isUi = (path = '') => UI_FILE.test(path) && !TEST_FILE.test(path)
  const isClaude = (path = '') => CLAUDE_FILE.test(path) && !path.startsWith('src/')
  return [
    { label: 'ui', reasons: files.filter((f) => isUi(f.path) || isUi(f.oldPath)).map((f) => f.path) },
    { label: 'external-api', reasons: files.filter(callsExternalApi).map((f) => f.path) },
    { label: 'restructure', reasons: restructureReasons(files, existingFolders) },
    {
      label: 'claude-config',
      reasons: files.filter((f) => isClaude(f.path) || isClaude(f.oldPath)).map((f) => f.path),
    },
  ].filter(({ reasons }) => reasons.length > 0)
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })

function readFiles(base, head) {
  const fields = git('diff', '--name-status', '-z', '-M', base, head).split('\0')
  const files = []
  for (let i = 0; fields[i]; ) {
    const status = fields[i++][0]
    const oldPath = status === 'R' || status === 'C' ? fields[i++] : undefined
    const path = fields[i++]
    const paths = oldPath ? [oldPath, path] : [path]
    const patch = git('diff', '--no-color', '--no-ext-diff', '-M', '-U0', base, head, '--', ...paths)
    const addedLines = patch
      .split('\n')
      .filter((line) => line.startsWith('+') && !line.startsWith('+++ '))
      .map((line) => line.slice(1))
    files.push({ status, path, oldPath, addedLines })
  }
  return files
}

function main([base, head]) {
  const folders = git('ls-tree', '-d', '--name-only', base, 'src/')
    .split('\n')
    .filter(Boolean)
    .map((path) => path.slice('src/'.length))
  const labels = (process.env.PR_LABELS ?? '').split('\n').filter(Boolean)
  const required = requiredLabels(readFiles(base, head), folders)
  const missing = required.filter(({ label }) => !labels.includes(label))

  const lines = required.map(({ label, reasons }) => {
    const shown = reasons.slice(0, 5).join(', ') + (reasons.length > 5 ? `, and ${reasons.length - 5} more` : '')
    return `- ${labels.includes(label) ? 'Labelled' : 'Waiting for a reviewer to add'} \`${label}\`: ${shown}`
  })
  const summary = lines.length > 0 ? lines.join('\n') : 'No review label needed.'
  console.log(summary)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`)
  if (missing.length > 0) {
    console.log(`::error::A reviewer must add: ${missing.map(({ label }) => label).join(', ')}`)
    process.exitCode = 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2))
