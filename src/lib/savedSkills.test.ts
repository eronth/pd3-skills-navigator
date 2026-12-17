import { describe, expect, it } from 'vitest'
import {
  activeGroup,
  addGroup,
  deleteGroup,
  deleteSection,
  groupPoints,
  groupSkills,
  loadGroups,
  makeGroup,
  makeSection,
  moveGroup,
  moveSkill,
  moveWithinSection,
  placeGroup,
  placeSkill,
  removeSkill,
  saveSkill,
  sectionOf,
  unsaveSkill,
  updateGroup,
  type SavedGroup,
} from './savedSkills'

describe('saved skills', () => {
  it('saves at the end by default', () => {
    expect(saveSkill(['a', 'b'], 'c')).toEqual(['a', 'b', 'c'])
  })

  it('saves before a given skill (dropped onto it)', () => {
    expect(saveSkill(['a', 'b'], 'c', 'b')).toEqual(['a', 'c', 'b'])
  })

  it('saving an already-saved skill moves it rather than duplicating it', () => {
    expect(saveSkill(['a', 'b', 'c'], 'c', 'a')).toEqual(['c', 'a', 'b'])
  })

  it('falls back to the end when the target is not saved', () => {
    expect(saveSkill(['a'], 'b', 'zzz')).toEqual(['a', 'b'])
  })

  it('unsaves', () => {
    expect(unsaveSkill(['a', 'b'], 'a')).toEqual(['b'])
  })

  it('moves forward and backward like a sortable list', () => {
    expect(moveSkill(['a', 'b', 'c'], 'a', 'c')).toEqual(['b', 'c', 'a'])
    expect(moveSkill(['a', 'b', 'c'], 'c', 'a')).toEqual(['c', 'a', 'b'])
    expect(moveSkill(['a', 'b'], 'a', 'missing')).toEqual(['a', 'b'])
  })
})

describe('saved groups', () => {
  const known = new Set(['a', 'b', 'c'])
  const store = (data: Record<string, unknown>) => (k: string) => (k in data ? JSON.stringify(data[k]) : null)

  it('migrates the old single list into the first group, dropping unknown ids', () => {
    const s = loadGroups(store({ 'pd3-skills-navigator:saved': ['a', 'gone', 'b'] }), known)
    expect(s.groups).toHaveLength(1)
    expect(activeGroup(s)).toMatchObject({ name: 'Group 1', skills: ['a', 'b'] })
  })

  it('loads stored groups and falls back to the first when the active id is missing', () => {
    const s = loadGroups(
      store({ 'pd3-skills-navigator:groups': { activeId: 'nope', groups: [{ id: 'x', name: 'Stealth', skills: ['c', 'zzz'] }, { id: 'y', name: 'Loud', skills: [] }] } }),
      known,
    )
    expect(s.activeId).toBe('x')
    expect(s.groups[0].skills).toEqual(['c'])
  })

  it('adds a new active group with the next free name', () => {
    const s = addGroup(loadGroups(() => null, known))
    expect(s.groups.map((g) => g.name)).toEqual(['Group 1', 'Group 2'])
    expect(activeGroup(s).name).toBe('Group 2')
  })

  it('deleting the active group activates its neighbor, and never leaves zero groups', () => {
    let s = addGroup(addGroup(loadGroups(() => null, known)))
    const [first, second] = s.groups
    s = { ...s, activeId: second.id }
    s = deleteGroup(s, second.id)
    expect(s.groups).toHaveLength(2)
    expect(s.activeId).toBe(s.groups[1].id)
    s = deleteGroup(deleteGroup(s, s.groups[1].id), first.id)
    expect(s.groups).toHaveLength(1)
    expect(s.activeId).toBe(s.groups[0].id)
  })

  it('reorders groups and keeps the active one', () => {
    const s = addGroup(addGroup(loadGroups(() => null, known)))
    const [a, b, c] = s.groups.map((g) => g.id)
    const moved = moveGroup(s, c, a)
    expect(moved.groups.map((g) => g.id)).toEqual([c, a, b])
    expect(moved.activeId).toBe(s.activeId)
  })

  it('places a group before or after another, and returns the same object when nothing moves', () => {
    const s = addGroup(addGroup(loadGroups(() => null, known)))
    const [a, b, c] = s.groups.map((g) => g.id)
    const order = (x: typeof s) => x.groups.map((g) => g.id)
    expect(order(placeGroup(s, c, a, false))).toEqual([c, a, b])
    expect(order(placeGroup(s, c, a, true))).toEqual([a, c, b])
    expect(order(placeGroup(s, a, c, true))).toEqual([b, c, a])
    expect(placeGroup(s, c, b, true)).toBe(s)
    expect(placeGroup(s, a, a, true)).toBe(s)
  })

  it('updates one group only', () => {
    const s = addGroup(loadGroups(() => null, known))
    const next = updateGroup(s, s.groups[0].id, { name: 'Renamed', skills: ['a'] })
    expect(next.groups[0]).toMatchObject({ name: 'Renamed', skills: ['a'] })
    expect(next.groups[1]).toBe(s.groups[1])
  })
  it('gives groups without a role the one from the old saved filters', () => {
    const s = loadGroups(
      store({
        'pd3-skills-navigator:filters': { role: 'hacker' },
        'pd3-skills-navigator:groups': { activeId: 'x', groups: [{ id: 'x', name: 'A', skills: [] }, { id: 'y', name: 'B', skills: [], role: 'enforcer' }] },
      }),
      known,
    )
    expect(s.groups.map((g) => g.role)).toEqual(['hacker', 'enforcer'])
    expect(loadGroups(store({ 'pd3-skills-navigator:saved': ['a'] }), known).groups[0].role).toBe('novice')
  })
})

describe('sections in a group', () => {
  const known = new Set(['a', 'b', 'c', 'd'])
  const store = (data: Record<string, unknown>) => (k: string) => (k in data ? JSON.stringify(data[k]) : null)
  const withSection = (): SavedGroup => {
    const sec = { ...makeSection([], 'Maybe'), id: 's1', skills: ['c', 'd'] }
    return makeGroup([], ['a', 'b'], 'novice', [sec])
  }

  it('lists loose skills first, then each section, and knows where each one is', () => {
    const g = withSection()
    expect(groupSkills(g)).toEqual(['a', 'b', 'c', 'd'])
    expect([sectionOf(g, 'a'), sectionOf(g, 'c'), sectionOf(g, 'zzz')]).toEqual([null, 's1', undefined])
  })

  it('places a skill into a section, moving it out of wherever it was', () => {
    let g = placeSkill(withSection(), 'a', 's1', 'd')
    expect(g.skills).toEqual(['b'])
    expect(g.sections[0].skills).toEqual(['c', 'a', 'd'])
    g = placeSkill(g, 'd', null)
    expect(g.skills).toEqual(['b', 'd'])
    expect(placeSkill(g, 'a', 'no-such-section')).toBe(g)
  })

  it('saves a new skill straight into a section, and removes from anywhere', () => {
    const g = placeSkill(withSection(), 'new', 's1')
    expect(g.sections[0].skills).toEqual(['c', 'd', 'new'])
    expect(groupSkills(removeSkill(g, 'c'))).toEqual(['a', 'b', 'd', 'new'])
  })

  it('reorders only within one list', () => {
    const g = withSection()
    expect(moveWithinSection(g, 'd', 'c').sections[0].skills).toEqual(['d', 'c'])
    expect(moveWithinSection(g, 'a', 'c')).toBe(g)
  })

  it('deleting a section keeps its skills, as loose ones', () => {
    const g = deleteSection(withSection(), 's1')
    expect(g.sections).toEqual([])
    expect(g.skills).toEqual(['a', 'b', 'c', 'd'])
  })

  it('counts section skills in the points', () => {
    expect(groupPoints(withSection())).toBe(0) // unknown ids cost nothing
  })

  it('loads sections, defaulting old groups to none and dropping a skill listed twice', () => {
    const s = loadGroups(
      store({
        'pd3-skills-navigator:groups': {
          activeId: 'x',
          groups: [
            { id: 'x', name: 'A', skills: ['a'], sections: [{ id: 's', name: 'Later', skills: ['a', 'b', 'zzz'], collapsed: true }] },
            { id: 'y', name: 'B', skills: ['c'] },
          ],
        },
      }),
      known,
    )
    expect(s.groups[0].sections).toEqual([{ id: 's', name: 'Later', skills: ['b'], collapsed: true }])
    expect(s.groups[1].sections).toEqual([])
  })
})
