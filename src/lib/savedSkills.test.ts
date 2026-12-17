import { describe, expect, it } from 'vitest'
import { activeGroup, addGroup, deleteGroup, loadGroups, moveGroup, placeGroup, moveSkill, saveSkill, unsaveSkill, updateGroup } from './savedSkills'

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
