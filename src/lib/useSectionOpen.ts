import { useCallback, useSyncExternalStore } from 'react'

/**
 * Open/closed state for collapsible sections, remembered across visits.
 * Sections the user hasn't touched fall back to their default.
 */

const STORAGE_KEY = 'pd3-skills-navigator:sections'
const listeners = new Set<() => void>()

let saved: Record<string, boolean> = (() => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
  } catch {
    return {}
  }
})()

function setSaved(id: string, open: boolean) {
  saved = { ...saved, [id]: open }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  } catch {
    /* storage blocked: state just won't persist */
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Matches the single-column breakpoint in App.css. */
export const isNarrowScreen = () => matchMedia('(max-width: 820px)').matches

export function useSectionOpen(id: string, defaultOpen: boolean) {
  const open = useSyncExternalStore(subscribe, () => saved[id] ?? defaultOpen)
  const toggle = useCallback(() => setSaved(id, !open), [id, open])
  return [open, toggle] as const
}
