import { useEffect, useState } from 'react'
import { DEFAULT_FILTERS, type Filters } from './filter'
import { filtersToParams, paramsToFilters } from './urlState'

const STORAGE_KEY = 'pd3-skills-navigator:filters'

function initialFilters(): Filters {
  const fromUrl = paramsToFilters(new URLSearchParams(location.search))
  if (fromUrl) return fromUrl
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    // Merge over defaults so fields added later get a value.
    if (saved) return { ...DEFAULT_FILTERS, ...JSON.parse(saved) }
  } catch {
    /* corrupt or blocked storage: start fresh */
  }
  return DEFAULT_FILTERS
}

/**
 * Filter state, read from the URL (a shared link) or else from the last visit.
 * Every change is mirrored to both, so the address bar is always a shareable link.
 */
export function useFilters() {
  const [filters, setFilters] = useState(initialFilters)

  useEffect(() => {
    const query = filtersToParams(filters).toString()
    history.replaceState(null, '', query ? `?${query}` : location.pathname)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filters))
    } catch {
      /* storage full or blocked: not worth failing over */
    }
  }, [filters])

  return [filters, setFilters] as const
}
