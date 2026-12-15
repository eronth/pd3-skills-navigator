import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTERS, filterSkills, type Filters } from '../lib/filter'
import { DEFAULT_ROLE, effectiveCost, isFree, roleOf, ROLES } from './roles'
import { SKILL_BY_ID, SKILLS } from './skills'

describe('roles', () => {
  it('has Novice as a role with no perk and no free skills', () => {
    const novice = roleOf(DEFAULT_ROLE)
    expect(novice.name).toBe('Novice')
    expect(novice.perk).toBeNull()
    expect(novice.freeSkills).toEqual([])
  })

  it('every free skill id is a real skill, and every other role has a perk and 1 to 3 free skills', () => {
    for (const r of ROLES) {
      for (const id of r.freeSkills) expect(SKILL_BY_ID.has(id), `${r.name}: ${id}`).toBe(true)
      if (r.id === DEFAULT_ROLE) continue
      expect(r.perk, r.name).not.toBeNull()
      expect(r.freeSkills.length, r.name).toBeGreaterThanOrEqual(1)
      expect(r.freeSkills.length, r.name).toBeLessThanOrEqual(3)
    }
  })

  it('an unknown role falls back to Novice', () => {
    expect(roleOf('nope').id).toBe(DEFAULT_ROLE)
  })

  it('a free skill costs 0 with its role and full price without', () => {
    const locksmith = SKILL_BY_ID.get('pd3_skill_perk_locksmith')!
    expect(isFree(locksmith, 'professional')).toBe(true)
    expect(effectiveCost(locksmith, 'professional')).toBe(0)
    expect(effectiveCost(locksmith, DEFAULT_ROLE)).toBe(locksmith.cost)
  })

  it('cost sorting uses the cost with your role', () => {
    const f: Filters = { ...DEFAULT_FILTERS, role: 'professional', sort: 'cost' }
    const first = filterSkills(SKILLS, f).slice(0, 2).map((r) => r.skill.id).sort()
    expect(first).toEqual(['pd3_skill_perk_beast_of_burden', 'pd3_skill_perk_locksmith'])
  })
})
