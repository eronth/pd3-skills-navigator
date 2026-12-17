import { DEFAULT_ROLE, effectiveCost, isFree, roleOf, ROLES } from '../data/roles'
import type { Skill } from '../data/types'

/**
 * Sharing a saved group as plain text, so it stays out of the URL and still reads well
 * when pasted into a chat:
 *
 *   PD3 skill group: Loud DPS
 *   Role: Grifter
 *   - Above Suspicion (2 pts)
 *   - Adrenaline Rush (free with Grifter)
 *
 *   Maybe include:
 *   - Breather (1 pt)
 *   Total: 3 pts · paste into pd3skillnavigator.com to import
 *
 * Parsing is forgiving: any line that names a skill counts (bullets, numbering and the
 * "(N pts)" / "(free with ...)" suffix are optional), so a hand-typed list works too.
 * A line ending in ":" that isn't a skill starts a section; skills after it go there.
 */

const HEADER = 'PD3 skill group:'
const ROLE = 'Role:'
const SITE = 'pd3skillnavigator.com'

const pts = (n: number) => `${n} ${n === 1 ? 'pt' : 'pts'}`

export function formatGroup(name: string, skills: Skill[], roleId = DEFAULT_ROLE, sections: { name: string; skills: Skill[] }[] = []): string {
  const role = roleOf(roleId)
  const all = [...skills, ...sections.flatMap((sec) => sec.skills)]
  const total = all.reduce((sum, s) => sum + effectiveCost(s, roleId), 0)
  const entry = (s: Skill) => `- ${s.name} (${isFree(s, roleId) ? `free with ${role.name}` : pts(s.cost)})`
  return [
    `${HEADER} ${name}`,
    ...(roleId !== DEFAULT_ROLE ? [`${ROLE} ${role.name}`] : []),
    ...skills.map(entry),
    ...sections.flatMap((sec) => ['', `${sec.name}:`, ...sec.skills.map(entry)]),
    `Total: ${pts(total)} · paste into ${SITE} to import`,
  ].join('\n')
}

export interface ParsedGroup {
  /** From the header line, if there was one. */
  name?: string
  /** Role id from the "Role:" line, if it named a known role. */
  role?: string
  /** Skill ids before any section line, in pasted order. No skill appears twice in the whole group. */
  skills: string[]
  /** "Name:" lines and the skills under each. */
  sections: { name: string; skills: string[] }[]
  /** Lines that looked like entries but matched no skill. */
  unknown: string[]
}

/** How many skills a parsed group has, sections included. */
export const parsedCount = (p: ParsedGroup) => p.skills.length + p.sections.reduce((n, s) => n + s.skills.length, 0)

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()

/** Strips list markers ("-", "*", "•", "1.", "2)") and a trailing "(N pts)" or "(free with ...)". */
const entryText = (line: string) =>
  line
    .replace(/^\s*(?:[-*•–]|\d+[.)])\s*/, '')
    .replace(/\s*\(\s*(?:\d+\s*pts?|free with [^)]*)\s*\)\s*$/i, '')

export function parseGroup(text: string, all: Skill[]): ParsedGroup {
  const byName = new Map(all.flatMap((s) => [s.name, ...s.aliases].map((n) => [normalize(n), s.id] as const)))
  const out: ParsedGroup = { skills: [], sections: [], unknown: [] }
  const seen = new Set<string>()
  let into = out.skills

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    if (line.toLowerCase().startsWith(HEADER.toLowerCase())) {
      const name = line.slice(HEADER.length).trim()
      if (name) out.name = name
      continue
    }
    if (/^total:/i.test(line)) continue
    if (line.toLowerCase().startsWith(ROLE.toLowerCase())) {
      const wanted = normalize(line.slice(ROLE.length))
      const role = ROLES.find((r) => normalize(r.name) === wanted || r.id === wanted)
      if (role) out.role = role.id
      else out.unknown.push(line)
      continue
    }

    const id = byName.get(normalize(entryText(line)))
    if (id) {
      if (!seen.has(id)) into.push(id)
      seen.add(id)
    } else if (line.endsWith(':') && line.length > 1) {
      const section = { name: line.slice(0, -1).trim().slice(0, 40), skills: [] as string[] }
      out.sections.push(section)
      into = section.skills
    } else {
      out.unknown.push(line)
    }
  }
  return out
}
