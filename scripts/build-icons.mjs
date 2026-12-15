// Builds a full icon set from each icons/<name>/favicon.svg, plus icons/preview.html to compare them.
// Usage: npm run icons
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const ROOT = 'icons'

/** iOS rounds home-screen icons itself, so those get square corners. */
const fullBleed = (svg) => svg.replace(/(<rect width="64" height="64") rx="\d+"/, '$1')

const png = (svg, size) => sharp(Buffer.from(svg), { density: 72 * (size / 64) * 2 }).resize(size, size).png().toBuffer()

/** A .ico holding PNG images (supported by every browser that still asks for .ico). */
function ico(images) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(1, 2) // type: icon
  header.writeUInt16LE(images.length, 4)
  let offset = 6 + 16 * images.length
  const entries = images.map(({ size, data }) => {
    const e = Buffer.alloc(16)
    e.writeUInt8(size >= 256 ? 0 : size, 0)
    e.writeUInt8(size >= 256 ? 0 : size, 1)
    e.writeUInt16LE(1, 4) // color planes
    e.writeUInt16LE(32, 6) // bits per pixel
    e.writeUInt32LE(data.length, 8)
    e.writeUInt32LE(offset, 12)
    offset += data.length
    return e
  })
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)])
}

const sets = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(ROOT, d.name, 'favicon.svg')))
  .map((d) => d.name)
  .sort()

for (const name of sets) {
  const dir = join(ROOT, name)
  const svg = readFileSync(join(dir, 'favicon.svg'), 'utf8')
  const icoSizes = [16, 32, 48]
  writeFileSync(join(dir, 'favicon.ico'), ico(await Promise.all(icoSizes.map(async (size) => ({ size, data: await png(svg, size) })))))
  writeFileSync(join(dir, 'apple-touch-icon.png'), await png(fullBleed(svg), 180))
  writeFileSync(join(dir, 'icon-192.png'), await png(svg, 192))
  writeFileSync(join(dir, 'icon-512.png'), await png(svg, 512))
  console.log(`Built ${dir}`)
}

// Side-by-side comparison at real sizes, in dark and light browser tabs
const rows = sets
  .map((n) => {
    const sizes = [16, 32, 64, 128].map((s) => `<td><img src="${n}/favicon.svg" width="${s}" height="${s}" alt=""></td>`).join('')
    const tab = (cls) => `<div class="tab ${cls}"><img src="${n}/favicon.svg" width="16" height="16" alt=""> PAYDAY 3 Skill Navigator</div>`
    return `<tr><th>${n}</th>${sizes}<td>${tab('dark')}${tab('light')}</td><td><img src="${n}/apple-touch-icon.png" width="60" height="60" class="ios" alt=""></td></tr>`
  })
  .join('\n')
writeFileSync(
  join(ROOT, 'preview.html'),
  `<!doctype html><meta charset="utf-8"><title>Icon sets</title>
<style>
  body { background: #2a2d34; color: #f1f1ee; font: 14px system-ui; padding: 16px; }
  td, th { padding: 10px 14px; text-align: center; }
  th { text-align: left; }
  .tab { display: flex; gap: 8px; align-items: center; width: 230px; margin: 4px 0; padding: 8px 12px; border-radius: 8px 8px 0 0; font-size: 12px; }
  .tab.dark { background: #202227; }
  .tab.light { background: #f1f1ee; color: #111; }
  .ios { border-radius: 13px; }
</style>
<p>Switch the live icon with <code>npm run icon:use -- &lt;name&gt;</code> (a prefix like <code>e</code> works).</p>
<table><tr><th></th><th>16</th><th>32</th><th>64</th><th>128</th><th>browser tab</th><th>iOS home screen</th></tr>
${rows}
</table>
`,
)
console.log(`Wrote ${ROOT}/preview.html`)
