import { useEffect, useState } from 'react'
import { DEFAULT_ROLE, effectiveCost, ROLE_BY_ID } from '../data/roles'
import { SKILL_BY_ID } from '../data/skills'

/**
 * Saved ("starred") skills: named groups of ordered skill ids, kept in this browser only.
 * Not in the URL, so opening someone's link never overwrites your lists.
 */

/** Where the single pre-groups list lived; read once to migrate it. */
const STORAGE_KEY = 'pd3-skills-navigator:saved'

/** Adds a skill before `beforeId`, or at the end. Already saved: moves it there instead. */
export function saveSkill(list: string[], id: string, beforeId?: string): string[] {
  const rest = list.filter((x) => x !== id)
  const i = beforeId ? rest.indexOf(beforeId) : -1
  return i < 0 ? [...rest, id] : [...rest.slice(0, i), id, ...rest.slice(i)]
}

export const unsaveSkill = (list: string[], id: string) => list.filter((x) => x !== id)

/** Moves a saved skill to where `overId` is, shifting the others (sortable-list behavior). */
export function moveSkill(list: string[], id: string, overId: string): string[] {
  const from = list.indexOf(id)
  const to = list.indexOf(overId)
  if (from < 0 || to < 0 || from === to) return list
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

/** A named list of saved skills with its own role; one group is active and receives new saves. */
export interface SavedGroup {
  id: string
  name: string
  skills: string[]
  /** Role id: decides which of this group's skills are free. */
  role: string
}

export interface SavedGroups {
  groups: SavedGroup[]
  activeId: string
}

const GROUPS_KEY = 'pd3-skills-navigator:groups'
/** Filters used to carry the role; read once so existing users keep theirs. */
const FILTERS_KEY = 'pd3-skills-navigator:filters'

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

/** "Group N" with the lowest N not already taken. */
function nextName(groups: SavedGroup[]) {
  const names = new Set(groups.map((g) => g.name))
  let n = groups.length + 1
  while (names.has(`Group ${n}`)) n++
  return `Group ${n}`
}

export function makeGroup(groups: SavedGroup[], skills: string[] = [], role = DEFAULT_ROLE): SavedGroup {
  return { id: newId(), name: nextName(groups), skills, role }
}

/** What a group costs you: skills its role makes free count as 0. */
export const groupPoints = (g: SavedGroup) =>
  g.skills.reduce((sum, id) => sum + (SKILL_BY_ID.has(id) ? effectiveCost(SKILL_BY_ID.get(id)!, g.role) : 0), 0)

export const activeGroup = (s: SavedGroups) => s.groups.find((g) => g.id === s.activeId) ?? s.groups[0]

export function updateGroup(s: SavedGroups, id: string, patch: Partial<Omit<SavedGroup, 'id'>>): SavedGroups {
  return { ...s, groups: s.groups.map((g) => (g.id === id ? { ...g, ...patch } : g)) }
}

/** Adds an empty group and makes it active. */
export function addGroup(s: SavedGroups): SavedGroups {
  const g = makeGroup(s.groups)
  return { groups: [...s.groups, g], activeId: g.id }
}

/** Adds a group with the given skills (e.g. pasted in) and makes it active. A taken name gets " (2)", " (3)"... */
export function importGroup(s: SavedGroups, name: string | undefined, skills: string[], role = DEFAULT_ROLE): SavedGroups {
  const g = makeGroup(s.groups, skills, role)
  if (name) {
    const taken = new Set(s.groups.map((x) => x.name))
    let n = 2
    g.name = name
    while (taken.has(g.name)) g.name = `${name} (${n++})`
  }
  return { groups: [...s.groups, g], activeId: g.id }
}

/** Moves a group to where `overId` is, shifting the others (sortable-list behavior). */
export function moveGroup(s: SavedGroups, id: string, overId: string): SavedGroups {
  const ids = moveSkill(s.groups.map((g) => g.id), id, overId)
  return { ...s, groups: ids.map((x) => s.groups.find((g) => g.id === x)!) }
}

/** Puts a group just before or after `targetId`. Unchanged (same object) if it's already there. */
export function placeGroup(s: SavedGroups, id: string, targetId: string, after: boolean): SavedGroups {
  const moving = s.groups.find((g) => g.id === id)
  if (!moving || id === targetId) return s
  const rest = s.groups.filter((g) => g.id !== id)
  const i = rest.findIndex((g) => g.id === targetId)
  if (i < 0) return s
  const groups = [...rest.slice(0, i + (after ? 1 : 0)), moving, ...rest.slice(i + (after ? 1 : 0))]
  return groups.every((g, j) => g === s.groups[j]) ? s : { ...s, groups }
}

/** Removes a group; if it was active, its neighbor becomes active. There is always at least one group. */
export function deleteGroup(s: SavedGroups, id: string): SavedGroups {
  const i = s.groups.findIndex((g) => g.id === id)
  if (i < 0) return s
  const groups = s.groups.filter((g) => g.id !== id)
  if (!groups.length) groups.push(makeGroup([]))
  const activeId = s.activeId === id ? groups[Math.min(i, groups.length - 1)].id : s.activeId
  return { groups, activeId }
}

/** Reads stored groups, or turns a pre-groups saved list into the first group. Drops unknown skill ids. */
export function loadGroups(read: (key: string) => string | null, knownIds: Set<string>): SavedGroups {
  const clean = (ids: unknown) => (Array.isArray(ids) ? ids.filter((id): id is string => knownIds.has(id)) : [])
  const validRole = (r: unknown) => (typeof r === 'string' && ROLE_BY_ID.has(r) ? r : undefined)
  // Before roles moved onto groups they lived in the saved filters: groups without one get that
  let oldRole = DEFAULT_ROLE
  try {
    oldRole = validRole(JSON.parse(read(FILTERS_KEY) ?? '{}')?.role) ?? DEFAULT_ROLE
  } catch {
    /* ignore */
  }
  try {
    const raw = JSON.parse(read(GROUPS_KEY) ?? 'null')
    if (raw && Array.isArray(raw.groups) && raw.groups.length) {
      const groups: SavedGroup[] = raw.groups.map((g: Partial<SavedGroup>, i: number) => ({
        id: typeof g.id === 'string' ? g.id : newId(),
        name: typeof g.name === 'string' && g.name.trim() ? g.name : `Group ${i + 1}`,
        skills: clean(g.skills),
        role: validRole(g.role) ?? oldRole,
      }))
      const activeId = groups.some((g) => g.id === raw.activeId) ? raw.activeId : groups[0].id
      return { groups, activeId }
    }
  } catch {
    /* fall through */
  }
  let legacy: string[] = []
  try {
    legacy = clean(JSON.parse(read(STORAGE_KEY) ?? '[]'))
  } catch {
    /* ignore */
  }
  const g = makeGroup([], legacy, oldRole)
  return { groups: [g], activeId: g.id }
}

/** Saved groups, kept in this browser. */
export function useSavedGroups(knownIds: Set<string>) {
  const [state, setState] = useState<SavedGroups>(() => {
    try {
      return loadGroups((k) => localStorage.getItem(k), knownIds)
    } catch {
      return loadGroups(() => null, knownIds)
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(GROUPS_KEY, JSON.stringify(state))
    } catch {
      /* storage blocked: the groups just won't persist */
    }
  }, [state])

  return [state, setState] as const
}
