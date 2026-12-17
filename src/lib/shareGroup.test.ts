import { describe, expect, it } from 'vitest'
import { ROLE_BY_ID } from '../data/roles'
import { SKILL_BY_ID, SKILLS } from '../data/skills'
import { importGroup, loadGroups } from './savedSkills'
import { formatGroup, parseGroup } from './shareGroup'

const ids = SKILLS.slice(0, 3).map((s) => s.id)
const skills = ids.map((id) => SKILL_BY_ID.get(id)!)

describe('sharing groups as text', () => {
  it('round-trips name and order', () => {
    const text = formatGroup('Loud DPS', [...skills].reverse())
    expect(parseGroup(text, SKILLS)).toEqual({ name: 'Loud DPS', skills: [...ids].reverse(), unknown: [] })
  })

  it('accepts a loose hand-typed list and reports what it could not match', () => {
    const text = `1. ${skills[0].name.toUpperCase()}\n\n• ${skills[1].name}  (9 pts)\nNot a skill\n- ${skills[0].name}`
    expect(parseGroup(text, SKILLS)).toEqual({ name: undefined, skills: ids.slice(0, 2), unknown: ['Not a skill'] })
  })

  it('matches aliases when pasting', () => {
    expect(parseGroup('- Pump Up The Jam', SKILLS).skills).toEqual(['pd3_skill_perk_pump_the_jam'])
  })

  it('keeps names with punctuation intact', () => {
    const bags = SKILLS.find((s) => s.name === 'Stockpile: Bags+')!
    expect(parseGroup(`- Stockpile: Bags+ (1 pt)`, SKILLS).skills).toEqual([bags.id])
  })

  it('imports as a new active group, renaming on a clash', () => {
    let s = loadGroups(() => null, new Set())
    s = importGroup(s, 'Group 1', ids)
    expect(s.groups.map((g) => g.name)).toEqual(['Group 1', 'Group 1 (2)'])
    expect(s.activeId).toBe(s.groups[1].id)
    expect(s.groups[1].skills).toEqual(ids)
  })
  it('carries the role, marks its free skills and leaves them out of the total', () => {
    const grifter = ROLE_BY_ID.get('grifter')!
    const free = SKILL_BY_ID.get(grifter.freeSkills[0])!
    const paid = skills.find((s) => !grifter.freeSkills.includes(s.id))!
    const text = formatGroup('Sneaky', [free, paid], 'grifter')
    expect(text).toContain('Role: Grifter')
    expect(text).toContain(`- ${free.name} (free with Grifter)`)
    expect(text).toContain(`Total: ${paid.cost} pt`)
    expect(parseGroup(text, SKILLS)).toEqual({ name: 'Sneaky', role: 'grifter', skills: [free.id, paid.id], unknown: [] })
  })

  it('leaves the role line out for Novice, and flags a role it does not know', () => {
    expect(formatGroup('Plain', skills)).not.toContain('Role:')
    expect(parseGroup('Role: Wizard', SKILLS)).toEqual({ skills: [], unknown: ['Role: Wizard'] })
  })

  it('imports with the pasted role', () => {
    const s = importGroup(loadGroups(() => null, new Set()), 'X', ids, 'hacker')
    expect(s.groups[1].role).toBe('hacker')
  })
})
