import type { Skill } from '../data/types'

/**
 * Sharing a saved group as plain text, so it stays out of the URL and still reads well
 * when pasted into a chat:
 *
 *   PD3 skill group: Loud DPS
 *   - Above Suspicion (2 pts)
 *   - Adrenaline Rush (4 pts)
 *   Total: 6 pts · paste into pd3skillnavigator.com to import
 *
 * Parsing is forgiving: any line that names a skill counts (bullets, numbering and the
 * "(N pts)" suffix are optional), so a hand-typed list works too.
 */

const HEADER = 'PD3 skill group:'
const SITE = 'pd3skillnavigator.com'

const pts = (n: number) => `${n} ${n === 1 ? 'pt' : 'pts'}`

export function formatGroup(name: string, skills: Skill[]): string {
  const total = skills.reduce((sum, s) => sum + s.cost, 0)
  return [
    `${HEADER} ${name}`,
    ...skills.map((s) => `- ${s.name} (${pts(s.cost)})`),
    `Total: ${pts(total)} · paste into ${SITE} to import`,
  ].join('\n')
}

export interface ParsedGroup {
  /** From the header line, if there was one. */
  name?: string
  /** Skill ids in pasted order, without duplicates. */
  skills: string[]
  /** Lines that looked like entries but matched no skill. */
  unknown: string[]
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()

/** Strips list markers ("-", "*", "•", "1.", "2)") and a trailing "(N pts)". */
const entryText = (line: string) =>
  line
    .replace(/^\s*(?:[-*•–]|\d+[.)])\s*/, '')
    .replace(/\s*\(\s*\d+\s*pts?\s*\)\s*$/i, '')

export function parseGroup(text: string, all: Skill[]): ParsedGroup {
  const byName = new Map(all.map((s) => [normalize(s.name), s.id]))
  const out: ParsedGroup = { skills: [], unknown: [] }

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    if (line.toLowerCase().startsWith(HEADER.toLowerCase())) {
      const name = line.slice(HEADER.length).trim()
      if (name) out.name = name
      continue
    }
    if (/^total:/i.test(line)) continue

    const id = byName.get(normalize(entryText(line)))
    if (id) {
      if (!out.skills.includes(id)) out.skills.push(id)
    } else {
      out.unknown.push(line)
    }
  }
  return out
}
