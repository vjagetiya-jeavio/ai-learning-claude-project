// Packs the production build into dist/weather-app.html, a single file that runs
// when it is opened in a browser, with no server or install.
import { readFileSync, writeFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(`../dist/${path}`, import.meta.url), 'utf8')

// Replacements are functions so that "$" in the bundled code is kept as it is.
const html = read('index.html')
  .replace(/<link rel="icon"[^>]*href="\/([^"]+)"[^>]*>/, (_, path) => {
    return `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(read(path))}">`
  })
  .replace(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/, (_, path) => `<style>${read(path)}</style>`)
  .replace(/<script type="module"[^>]*src="\/([^"]+)"[^>]*><\/script>/, (_, path) => {
    return `<script type="module">${read(path).replaceAll('</script', '<\\/script')}</script>`
  })

const leftover = html.match(/<(?:link|script)[^>]*(?:href|src)="\/[^"]*"/)
if (leftover) throw new Error(`Still loads a separate file: ${leftover[0]}`)

writeFileSync(new URL('../dist/weather-app.html', import.meta.url), html)
console.log('Created dist/weather-app.html')
