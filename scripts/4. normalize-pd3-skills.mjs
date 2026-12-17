// Turns a raw scrape (from scripts/2. scrape-pd3-skills.js) into src/data/skills.json.
// Usage: npm run data:skills [-- path/to/pd3-skills.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { applyCorrections } from './apply-corrections.mjs'

const src = resolve(process.argv[2] ?? 'scripts/scrape-results/pd3-skills.json')
const out = resolve('src/data/skills.json')
const raw = JSON.parse(readFileSync(src, 'utf8'))

const decode = (s) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')

// The site marks numbers with <b class="pd3value">. Keep them as separate
// segments so the UI can highlight them without injecting HTML.
function segments(html) {
  const parts = []
  const re = /<b class="pd3value">(.*?)<\/b>/g
  let last = 0
  for (const m of html.matchAll(re)) {
    if (m.index > last) parts.push(decode(html.slice(last, m.index)))
    parts.push({ v: decode(m[1]) })
    last = m.index + m[0].length
  }
  if (last < html.length) parts.push(decode(html.slice(last)))
  return parts.filter((p) => typeof p !== 'string' || p.length)
}

function unlock(list) {
  const first = list[0] ?? ''
  const i = first.indexOf(':')
  return i < 0 ? { type: 'Unknown', text: first } : { type: first.slice(0, i).trim(), text: first.slice(i + 1).trim() }
}

// Lets corrections.json write a description as plain text. Numbers are highlighted with the
// same rule the simulator uses (pd3SkillsBuilder.descHTML), so they come out like scraped ones.
const descriptionText = {
  toText: (segs) => segs.map((p) => (typeof p === 'string' ? p : p.v)).join(''),
  fromText: (text) =>
    segments(text.replace(/(^|[^\w.{])(\d+(?:\.\d+)?%?)(?![\w.]\w)/g, '$1<b class="pd3value">$2</b>')),
}

const problems = []
const skills = raw.map((s) => {
  if (!s.descriptionHtml) problems.push(`${s.name}: no description`)
  if (s.unlock.length !== 1) problems.push(`${s.name}: ${s.unlock.length} unlock entries`)
  return {
    id: s.id,
    name: s.name,
    category: s.group,
    cost: s.cost,
    tags: s.tags,
    description: segments(s.descriptionHtml ?? s.description ?? ''),
    unlock: unlock(s.unlock),
  }
})
const corrected = applyCorrections('skills', skills, problems, { description: descriptionText })
skills.sort((a, b) => a.name.localeCompare(b.name))

writeFileSync(out, JSON.stringify(skills, null, 1) + '\n')
console.log(`Wrote ${skills.length} skills to ${out} (${corrected} fields from corrections.json)`)
if (problems.length) console.warn('Check these:\n  ' + problems.join('\n  '))
