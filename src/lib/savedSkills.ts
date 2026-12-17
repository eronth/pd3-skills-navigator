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

/** A named, collapsible bunch of saved skills inside a group, e.g. "Maybe include". */
export interface SavedSection {
  id: string
  name: string
  skills: string[]
  collapsed: boolean
}

/** A named list of saved skills with its own role; one group is active and receives new saves. */
export interface SavedGroup {
  id: string
  name: string
  /** Skills not in any section; shown first. For every saved skill use groupSkills. */
  skills: string[]
  sections: SavedSection[]
  /** Role id: decides which of this group's skills are free. */
  role: string
}

/** Every skill saved in a group, in display order: loose ones, then each section's. */
export const groupSkills = (g: SavedGroup) => [...g.skills, ...g.sections.flatMap((s) => s.skills)]

/** Which section a saved skill is in: its id, null if loose, undefined if not saved here. */
export function sectionOf(g: SavedGroup, skillId: string): string | null | undefined {
  if (g.skills.includes(skillId)) return null
  return g.sections.find((s) => s.skills.includes(skillId))?.id
}

/** Takes a skill out of a group, wherever it is. */
export function removeSkill(g: SavedGroup, skillId: string): SavedGroup {
  return {
    ...g,
    skills: unsaveSkill(g.skills, skillId),
    sections: g.sections.map((s) => (s.skills.includes(skillId) ? { ...s, skills: unsaveSkill(s.skills, skillId) } : s)),
  }
}

/**
 * Puts a skill into a section (null: loose), before `beforeId` or at the end.
 * Saves it if it wasn't saved; moves it if it was saved anywhere else in the group.
 */
export function placeSkill(g: SavedGroup, skillId: string, sectionId: string | null, beforeId?: string): SavedGroup {
  const out = removeSkill(g, skillId)
  if (sectionId === null) return { ...out, skills: saveSkill(out.skills, skillId, beforeId) }
  if (!out.sections.some((s) => s.id === sectionId)) return g
  return { ...out, sections: out.sections.map((s) => (s.id === sectionId ? { ...s, skills: saveSkill(s.skills, skillId, beforeId) } : s)) }
}

/** Reorders within the list `overId` is in, like moveSkill. Does nothing across lists: use placeSkill. */
export function moveWithinSection(g: SavedGroup, skillId: string, overId: string): SavedGroup {
  const from = sectionOf(g, skillId)
  if (from === undefined || from !== sectionOf(g, overId)) return g
  if (from === null) return { ...g, skills: moveSkill(g.skills, skillId, overId) }
  return { ...g, sections: g.sections.map((s) => (s.id === from ? { ...s, skills: moveSkill(s.skills, skillId, overId) } : s)) }
}

export function makeSection(sections: SavedSection[], name?: string, skills: string[] = []): SavedSection {
  const names = new Set(sections.map((s) => s.name))
  let n = sections.length + 1
  let fallback = 'New section'
  while (names.has(fallback)) fallback = `New section ${n++}`
  return { id: newId(), name: name || fallback, skills, collapsed: false }
}

export function updateSection(g: SavedGroup, sectionId: string, patch: Partial<Omit<SavedSection, 'id'>>): SavedGroup {
  return { ...g, sections: g.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)) }
}

/** Removes a section; its skills stay saved, moving to the end of the loose ones. */
export function deleteSection(g: SavedGroup, sectionId: string): SavedGroup {
  const gone = g.sections.find((s) => s.id === sectionId)
  if (!gone) return g
  return { ...g, skills: [...g.skills, ...gone.skills], sections: g.sections.filter((s) => s.id !== sectionId) }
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

export function makeGroup(groups: SavedGroup[], skills: string[] = [], role = DEFAULT_ROLE, sections: SavedSection[] = []): SavedGroup {
  return { id: newId(), name: nextName(groups), skills, sections, role }
}

/** What some skills cost you with a role: skills it makes free count as 0. */
export const skillPoints = (ids: string[], role: string) =>
  ids.reduce((sum, id) => sum + (SKILL_BY_ID.has(id) ? effectiveCost(SKILL_BY_ID.get(id)!, role) : 0), 0)

/** What a group costs you, sections included. */
export const groupPoints = (g: SavedGroup) => skillPoints(groupSkills(g), g.role)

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
export function importGroup(
  s: SavedGroups,
  name: string | undefined,
  skills: string[],
  role = DEFAULT_ROLE,
  sections: { name: string; skills: string[] }[] = [],
): SavedGroups {
  const made: SavedSection[] = []
  for (const sec of sections) made.push(makeSection(made, sec.name, sec.skills))
  const g = makeGroup(s.groups, skills, role, made)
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
      const groups: SavedGroup[] = raw.groups.map((g: Partial<SavedGroup>, i: number) => {
        // A skill is in one place only: the first one it's found in wins
        const seen = new Set<string>()
        const once = (ids: unknown) => clean(ids).filter((id) => !seen.has(id) && !!seen.add(id))
        const skills = once(g.skills)
        const sections: SavedSection[] = Array.isArray(g.sections)
          ? (g.sections as unknown[])
              .filter((sec): sec is Partial<SavedSection> => !!sec && typeof sec === 'object')
              .map((sec, j) => ({
                id: typeof sec.id === 'string' ? sec.id : newId(),
                name: typeof sec.name === 'string' && sec.name.trim() ? sec.name : `Section ${j + 1}`,
                skills: once(sec.skills),
                collapsed: sec.collapsed === true,
              }))
          : []
        return {
          id: typeof g.id === 'string' ? g.id : newId(),
          name: typeof g.name === 'string' && g.name.trim() ? g.name : `Group ${i + 1}`,
          skills,
          sections,
          role: validRole(g.role) ?? oldRole,
        }
      })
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
