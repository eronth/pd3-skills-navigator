// Turns a raw scrape (from scripts/1. scrape-pd3-roles.js) into src/data/roles.json.
// Usage: npm run data:roles [-- path/to/pd3-roles.json]
// Run data:skills first: free skill ids are checked against src/data/skills.json.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { applyCorrections } from './apply-corrections.mjs'

const src = resolve(process.argv[2] ?? 'scripts/scrape-results/pd3-roles.json')
const out = resolve('src/data/roles.json')
const raw = JSON.parse(readFileSync(src, 'utf8'))
const skillIds = new Set(JSON.parse(readFileSync(resolve('src/data/skills.json'), 'utf8')).map((s) => s.id))

// The site has no "no role" entry; Novice is this app's default (DEFAULT_ROLE in src/data/roles.ts).
const NOVICE = { id: 'novice', name: 'Novice', perk: null, freeSkills: [] }

const problems = []
const roles = raw.map((r) => {
  const role = {
    id: r.id,
    name: r.name,
    perk: r.perk?.name ? { name: r.perk.name, description: r.perk.description ?? '' } : null,
    freeSkills: r.freeSkills ?? [],
  }
  if (!role.perk) problems.push(`${role.name}: no perk`)
  if (role.perk && !role.perk.description) problems.push(`${role.name}: perk has no description`)
  if (role.freeSkills.length < 1 || role.freeSkills.length > 3) problems.push(`${role.name}: ${role.freeSkills.length} free skills`)
  for (const id of role.freeSkills) if (!skillIds.has(id)) problems.push(`${role.name}: unknown skill ${id}`)
  return role
})
if (!roles.some((r) => r.id === NOVICE.id)) roles.unshift(NOVICE)
const corrected = applyCorrections('roles', roles, problems)

const ids = roles.map((r) => r.id)
for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) problems.push(`duplicate role id ${id}`)

// Same compact layout as the hand-written file, one short block per role.
const s = JSON.stringify
const block = (r) =>
  [
    `  {`,
    `    "id": ${s(r.id)}, "name": ${s(r.name)},`,
    r.perk
      ? `    "perk": { "name": ${s(r.perk.name)}, "description": ${s(r.perk.description)} },\n    "freeSkills": [${r.freeSkills.map(s).join(', ')}]`
      : `    "perk": null, "freeSkills": [${r.freeSkills.map(s).join(', ')}]`,
    `  }`,
  ].join('\n')

writeFileSync(out, `[\n${roles.map(block).join(',\n')}\n]\n`)
console.log(`Wrote ${roles.length} roles to ${out} (${corrected} fields from corrections.json)`)
if (problems.length) console.warn('Check these:\n  ' + problems.join('\n  '))
