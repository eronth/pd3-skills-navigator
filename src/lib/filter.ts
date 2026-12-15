import type { Skill } from '../data/types'

export type MatchMode = 'any' | 'all'
export type SortKey = 'match' | 'name' | 'cost' | 'costDesc' | 'category'

export interface Filters {
  tags: string[]
  mode: MatchMode
  includeUntagged: boolean
  categories: string[]
  costs: number[]
  unlockTypes: string[]
  query: string
  sort: SortKey
}

export const DEFAULT_FILTERS: Filters = {
  tags: [],
  mode: 'any',
  includeUntagged: false,
  categories: [],
  costs: [],
  unlockTypes: [],
  query: '',
  sort: 'match',
}

/** Clears what's shown (tags, search, category...) but keeps the match and sort settings. */
export const clearFilters = (f: Filters): Filters => ({
  ...DEFAULT_FILTERS,
  mode: f.mode,
  includeUntagged: f.includeUntagged,
  sort: f.sort,
})

/** How many filter choices are in effect; a search counts as one. */
export const activeFilterCount = (f: Filters) =>
  f.tags.length + f.categories.length + f.costs.length + f.unlockTypes.length + (f.query.trim() ? 1 : 0)

export interface Result {
  skill: Skill
  /** Picked tags this skill has. */
  matched: string[]
}

const byName = (a: Result, b: Result) => a.skill.name.localeCompare(b.skill.name)

const SORTS: Record<SortKey, (a: Result, b: Result) => number> = {
  match: (a, b) => b.matched.length - a.matched.length || byName(a, b),
  name: byName,
  cost: (a, b) => a.skill.cost - b.skill.cost || byName(a, b),
  costDesc: (a, b) => b.skill.cost - a.skill.cost || byName(a, b),
  category: (a, b) => a.skill.category.localeCompare(b.skill.category) || byName(a, b),
}

/** An empty list means "no restriction". */
const allows = <T,>(picked: T[], v: T) => !picked.length || picked.includes(v)

export function filterSkills(skills: Skill[], f: Filters): Result[] {
  const words = f.query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const k = f.tags.length

  return skills
    .map((skill) => ({ skill, matched: skill.allTags.filter((t) => f.tags.includes(t)) }))
    .filter(({ skill, matched }) => {
      if (k) {
        const ok = f.mode === 'all' ? matched.length === k : matched.length > 0
        if (!ok && !(f.includeUntagged && !skill.allTags.length)) return false
      }
      if (!allows(f.categories, skill.category)) return false
      if (!allows(f.costs, skill.cost)) return false
      if (!allows(f.unlockTypes, skill.unlock.type)) return false
      if (words.length) {
        const hay = [skill.name, skill.text, skill.unlock.text, ...skill.allTags].join(' ').toLowerCase()
        if (!words.every((w) => hay.includes(w))) return false
      }
      return true
    })
    .sort(SORTS[f.sort])
}

/** Per picked tag, how many shown skills carry it, plus how many carry 2+. */
export function tagBreakdown(results: Result[], tags: string[]) {
  const tagged = results.filter((r) => r.matched.length)
  return {
    perTag: tags.map((tag) => ({ tag, count: tagged.filter((r) => r.matched.includes(tag)).length })),
    overlap: tagged.filter((r) => r.matched.length > 1).length,
  }
}

export const toggle = <T,>(xs: T[], v: T) => (xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v])
