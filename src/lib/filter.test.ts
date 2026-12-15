import { describe, expect, it } from 'vitest'
import { SKILLS, TAG_COUNTS } from '../data/skills'
import { clearFilters, DEFAULT_FILTERS, filterSkills, activeFilterCount, type Filters } from './filter'

const run = (f: Partial<Filters>) => filterSkills(SKILLS, { ...DEFAULT_FILTERS, ...f })
const names = (f: Partial<Filters>) => run(f).map((r) => r.skill.name)

describe('data', () => {
  it('loads every skill with a description and unlock', () => {
    expect(SKILLS).toHaveLength(148)
    for (const s of SKILLS) {
      expect(s.text.length).toBeGreaterThan(0)
      expect(s.unlock.type).not.toBe('Unknown')
    }
  })

  it('derives the hidden Runtime tag', () => {
    expect(TAG_COUNTS['Grants Runtime']).toBeGreaterThan(0)
    expect(names({ tags: ['Grants Runtime'] })).toContain('Playback')
  })
})

describe('filterSkills', () => {
  it('returns everything with no filters', () => {
    expect(run({})).toHaveLength(SKILLS.length)
  })

  it('"any" is a union and "all" an intersection', () => {
    const any = run({ tags: ['Shotgun', 'Tactical'] })
    const all = run({ tags: ['Shotgun', 'Tactical'], mode: 'all' })
    expect(any.length).toBeGreaterThan(all.length)
    expect(all.map((r) => r.skill.name)).toContain('Annihilation')
    expect(all.every((r) => r.matched.length === 2)).toBe(true)
  })

  it('sorts skills with more matches first', () => {
    const r = run({ tags: ['Shotgun', 'Tactical'] })
    expect(r[0].matched.length).toBe(2)
  })

  it('can include untagged skills alongside tag matches', () => {
    const withUntagged = run({ tags: ['SMG'], includeUntagged: true })
    expect(withUntagged.length).toBeGreaterThan(run({ tags: ['SMG'] }).length)
  })

  it('filters by category, cost and unlock type', () => {
    expect(run({ categories: ['Cunning'] }).every((r) => r.skill.category === 'Cunning')).toBe(true)
    expect(run({ costs: [5, 6] }).every((r) => r.skill.cost >= 5)).toBe(true)
    expect(run({ unlockTypes: ['Crimebond'] })).toHaveLength(3)
  })

  it('search matches every word across name, description and unlock', () => {
    expect(names({ query: 'medic bags deploy' })).toContain('Adrenaline Rush')
    expect(run({ query: 'zzzz-no-such-skill' })).toHaveLength(0)
  })
})

describe('clearFilters', () => {
  it('clears what is shown but keeps match and sort settings', () => {
    const f: Filters = { ...DEFAULT_FILTERS, tags: ['SMG'], query: 'x', costs: [3], mode: 'all', includeUntagged: true, sort: 'cost' }
    const cleared = clearFilters(f)
    expect(activeFilterCount(cleared)).toBe(0)
    expect(cleared).toMatchObject({ mode: 'all', includeUntagged: true, sort: 'cost' })
  })
})

describe('derived tags', () => {
  // Pinned so a rescrape that changes wording is noticed rather than silently dropping skills.
  const expected: Record<string, string[]> = {
    'Grants Adrenaline': ['Adrenaline Junkie', 'Adrenaline Rush', 'Hanging On', 'Rapid Response', 'Under Pressure'],
    'Grants Dodge': ['Dodge This', 'Escape Artist', 'Flow State', 'Hold Your Ground', 'On The Run', 'Smokescreen'],
    'Grants Runtime': ['Drone Hijack', 'Playback', 'Radio Star'],
    'Works Unmasked': ['Above Suspicion', 'Adrenaline Junkie', 'Adrenaline Sprint', 'Blend In', 'Concealed Carry', 'Hall Pass', 'Plain Sight', 'Thrill Seeker'],
    'Enemy Armor': ['Armor Breaker', 'Armor Shredder', 'Armor-Piercing', 'Breaking Point', 'Cracked', 'Crumple Zone', 'Heavy Caliber', 'Highly Conductive', 'Punch Through', 'Spoils of War', 'Sunburn'],
    'Your Armor': ['Armor Station', 'Dodge This', 'Extra Protection', 'Hanging On', 'Head Guard', 'Trauma Response'],
  }
  it.each(Object.entries(expected))('%s', (tag, skills) => {
    expect(names({ tags: [tag], sort: 'name' })).toEqual(skills)
  })
})
