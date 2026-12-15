// Makes one icon set the site's icon by copying it into public/.
// Usage: npm run icon:use -- <name>   (a unique prefix works, e.g. "e")
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const FILES = ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png']
const want = process.argv[2]
const sets = readdirSync('icons', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
const matches = want ? sets.filter((s) => s === want || s.startsWith(want)) : []

if (matches.length !== 1) {
  console.error(want ? `"${want}" matches ${matches.length ? matches.join(', ') : 'no set'}.` : 'Name an icon set.')
  console.error(`Sets: ${sets.join(', ')}`)
  process.exit(1)
}

const dir = join('icons', matches[0])
const missing = FILES.filter((f) => !existsSync(join(dir, f)))
if (missing.length) {
  console.error(`${dir} is missing ${missing.join(', ')}. Run "npm run icons" first.`)
  process.exit(1)
}

mkdirSync('public', { recursive: true })
for (const f of FILES) copyFileSync(join(dir, f), join('public', f))
console.log(`Now using ${matches[0]}. Reload the dev server tab (icons cache hard: try a private window).`)
