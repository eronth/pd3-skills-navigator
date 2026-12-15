import { CATEGORIES, COSTS, TAG_COUNTS, UNLOCK_TYPES } from '../data/skills'
import { DEFAULT_FILTERS, type Filters, type MatchMode, type SortKey } from './filter'

/**
 * Filters <-> query string, so a link reproduces a view.
 * Only non-default values are written; unknown values are dropped on read,
 * so old or hand-edited links degrade instead of breaking.
 */

const SORT_KEYS: SortKey[] = ['match', 'name', 'cost', 'costDesc', 'category']
const LIST_SEP = ','

export function filtersToParams(f: Filters): URLSearchParams {
  const p = new URLSearchParams()
  const list = (key: string, xs: (string | number)[]) => xs.length && p.set(key, xs.join(LIST_SEP))
  list('tags', f.tags)
  if (f.mode !== DEFAULT_FILTERS.mode) p.set('mode', f.mode)
  if (f.includeUntagged) p.set('untagged', '1')
  list('category', f.categories)
  list('cost', f.costs)
  list('unlock', f.unlockTypes)
  if (f.query.trim()) p.set('q', f.query)
  if (f.sort !== DEFAULT_FILTERS.sort) p.set('sort', f.sort)
  return p
}

/** Returns null when the URL carries no filters, so the caller can fall back to saved ones. */
export function paramsToFilters(p: URLSearchParams): Filters | null {
  if (![...p.keys()].length) return null
  const list = (key: string) => p.get(key)?.split(LIST_SEP).filter(Boolean) ?? []
  const known = <T,>(xs: T[], allowed: readonly T[]) => xs.filter((x) => allowed.includes(x))

  const mode = p.get('mode')
  const sort = p.get('sort') as SortKey | null
  return {
    tags: list('tags').filter((t) => t in TAG_COUNTS),
    mode: mode === 'all' || mode === 'any' ? (mode as MatchMode) : DEFAULT_FILTERS.mode,
    includeUntagged: p.get('untagged') === '1',
    categories: known(list('category'), CATEGORIES),
    costs: known(list('cost').map(Number), COSTS),
    unlockTypes: known(list('unlock'), UNLOCK_TYPES),
    query: p.get('q') ?? '',
    sort: sort && SORT_KEYS.includes(sort) ? sort : DEFAULT_FILTERS.sort,
  }
}
