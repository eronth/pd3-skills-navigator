import { useEffect, useState } from 'react'

/**
 * Saved ("starred") skills: an ordered list of skill ids, kept in this browser only.
 * Not in the URL, so opening someone's link never overwrites your list.
 */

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

/** Saved ids, minus any that no longer exist (e.g. a skill renamed in a game update). */
export function useSavedSkills(knownIds: Set<string>) {
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
      return Array.isArray(raw) ? raw.filter((id) => knownIds.has(id)) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
    } catch {
      /* storage blocked: the list just won't persist */
    }
  }, [saved])

  return [saved, setSaved] as const
}
