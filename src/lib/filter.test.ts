import { describe, expect, it } from 'vitest'
import { DERIVED_TAGS, SKILLS, TAG_COUNTS } from '../data/skills'
import { clearFilters, matchesQuery, DEFAULT_FILTERS, filterSkills, activeFilterCount, type Filters } from './filter'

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

  it('every hand-kept tag list names a real skill', () => {
    const known = new Set(SKILLS.flatMap((s) => [s.id, s.name]))
    for (const [, test] of DERIVED_TAGS) {
      if (Array.isArray(test)) {
        for (const key of test) expect(known, key).toContain(key)
      }
    }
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

  it('"no tags" ignores derived and "Should be" tags, which the game does not have', () => {
    const shown = names({ tags: ['SMG'], includeUntagged: true })
    expect(shown).toContain('High Marks') // only a "Should be" tag
    expect(shown).toContain('Dodge This') // only derived tags
    expect(shown).not.toContain('Armor Breaker') // has the game's Ammo Bag tag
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
  it('clears the panel but keeps the search and match and sort settings', () => {
    const f: Filters = { ...DEFAULT_FILTERS, tags: ['SMG'], query: 'x', costs: [3], mode: 'all', includeUntagged: true, sort: 'cost' }
    const cleared = clearFilters(f)
    expect(activeFilterCount(cleared)).toBe(0)
    expect(cleared).toMatchObject({ query: 'x', mode: 'all', includeUntagged: true, sort: 'cost' })
  })
})

describe('matchesQuery', () => {
  const skill = SKILLS.find((s) => s.name === 'Pump The Jam')!
  it('needs every word, and is false for an empty search', () => {
    expect(matchesQuery(skill, 'pump jam')).toBe(true)
    expect(matchesQuery(skill, 'pump zzz')).toBe(false)
    expect(matchesQuery(skill, '   ')).toBe(false)
  })
})

describe('aliases', () => {
  it('finds a skill by a name it is often mistaken for', () => {
    expect(names({ query: 'pump up the jam' })).toEqual(['Pump The Jam'])
  })

  it('every alias points at a real skill', async () => {
    const { ALIASES } = await import('../data/skills')
    const ids = new Set(SKILLS.map((s) => s.id))
    for (const id of Object.keys(ALIASES)) expect(ids, id).toContain(id)
  })
})

describe('derived tags', () => {
  // Pinned so a rescrape that changes wording is noticed rather than silently dropping skills.
  const expected: Record<string, string[]> = {
    'Grants Adrenaline': ['Adrenaline Junkie', 'Adrenaline Rush', 'Hanging On', 'Rapid Response', 'Under Pressure'],
    'Grants Dodge': ['Dodge This', 'Escape Artist', 'Flow State', 'Hold Your Ground', 'On The Run', 'Smokescreen'],
    'Grants Runtime': ['Drone Hijack', 'Playback', 'Radio Star', 'Security Expert'],
    'Marked': ['Hanging On', 'High Marks', 'Marked for Death', 'Marked for Execution', 'Pump The Jam', 'Relay Node', 'Security Expert', 'Spatial Awareness', 'Spotlight'],
    'Works Unmasked': ['Above Suspicion', 'Adrenaline Junkie', 'Adrenaline Sprint', 'Blend In', 'Concealed Carry', 'Hall Pass', 'Plain Sight', 'Thrill Seeker'],
    'Enemy Armor': ['Armor Breaker', 'Armor Shredder', 'Armor-Piercing', 'Breaking Point', 'Cracked', 'Crumple Zone', 'Heavy Caliber', 'Highly Conductive', 'Punch Through', 'Spoils of War', 'Sunburn'],
    'Your Armor': ['Armor Station', 'Dodge This', 'Extra Protection', 'Hanging On', 'Head Guard', 'Trauma Response'],
    'Stockpile': [
      'Stockpile: Bags', 'Stockpile: Bags+', 'Stockpile: Bags++', 'Stockpile: Deployables', 'Stockpile: Deployables+',
      'Stockpile: Throwables', 'Stockpile: Throwables+', 'Stockpile: Tools', 'Stockpile: Tools+', 'Stockpile: Weapons', 'Stockpile: Weapons+',
    ],
  }
  it.each(Object.entries(expected))('%s', (tag, skills) => {
    expect(names({ tags: [tag], sort: 'name' })).toEqual(skills)
  })
})

describe('weapon slots', () => {
  // The example from the design discussion: SMG/Tactical primary, Pistol/Versatile secondary.
  const weapons: Filters['weapons'] = [
    { type: 'SMG', trait: 'Tactical' },
    { type: 'Pistol', trait: 'Versatile' },
  ]
  const find = (f: Partial<Filters>, name: string) => run(f).find((r) => r.skill.name === name)

  it('a skill fits a gun through either its type or its trait', () => {
    // Armor Shredder is SMG + Versatile: SMG fits the primary, Versatile the secondary
    expect(find({ weapons }, 'Armor Shredder')?.matched).toEqual(['Primary', 'Secondary'])
    // Annihilation is Shotgun + Tactical: only Tactical fits, on the primary
    expect(find({ weapons }, 'Annihilation')?.matched).toEqual(['Primary'])
  })

  it('"all" keeps only skills that fit both guns', () => {
    const both = names({ weapons, mode: 'all' })
    expect(both).toContain('Armor Shredder')
    expect(both).not.toContain('Annihilation')
  })

  it('"any" keeps skills for either gun, both-gun skills first', () => {
    const r = run({ weapons })
    expect(r.map((x) => x.skill.name)).toContain('Annihilation')
    expect(r[0].matched).toHaveLength(2)
  })

  it('mixes with ordinary tags', () => {
    const r = run({ weapons: [weapons[0], { type: '', trait: '' }], tags: ['Smoke Grenade'] })
    expect(r.some((x) => x.matched.includes('Primary'))).toBe(true)
    expect(r.some((x) => x.matched.includes('Smoke Grenade'))).toBe(true)
  })

  it('an empty slot matches nothing and adds no tag', () => {
    expect(run({})).toHaveLength(SKILLS.length)
    expect(run({ weapons: [{ type: '', trait: 'Lethal' }, { type: '', trait: '' }] }).every((r) => r.skill.tags.includes('Lethal'))).toBe(true)
  })
})

describe('"Should be" category corrections', () => {
  it('every correction points at a real skill and a real category', async () => {
    const { SHOULD_BE, CATEGORIES } = await import('../data/skills')
    for (const [id, { category }] of Object.entries(SHOULD_BE)) {
      expect(SKILLS.some((s) => s.id === id), id).toBe(true)
      expect(CATEGORIES).toContain(category)
    }
  })

  it('High Marks shows under Survival with a "Should be" tag, and stays under Cunning', () => {
    const survival = run({ categories: ['Survival'] }).find((r) => r.skill.name === 'High Marks')
    expect(survival?.skill.derivedTags).toContain('Should be: Survival')
    expect(names({ categories: ['Cunning'] })).toContain('High Marks')
    expect(names({ categories: ['Firepower'] })).not.toContain('High Marks')
  })

  it('has no chip of its own in the filter panel', async () => {
    const { TAG_GROUPS } = await import('../data/skills')
    expect(TAG_GROUPS.flatMap((g) => g.tags)).not.toContain('Should be: Survival')
  })
})
