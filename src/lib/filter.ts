import { DEFAULT_ROLE, effectiveCost } from '../data/roles'
import { shouldBeTag } from '../data/skills'
import type { Skill } from '../data/types'

export type MatchMode = 'any' | 'all'
export type SortKey = 'match' | 'name' | 'cost' | 'costDesc' | 'category'

/** One of your guns. '' means not chosen. */
export interface WeaponSlot {
  type: string
  trait: string
}

/**
 * Each filled slot acts as one extra picked tag, named after the slot.
 * A skill has it if it carries the gun's type or its trait, which is how
 * weapon skills apply in game. So with "All", a skill must fit both guns.
 */
export const WEAPON_SLOT_NAMES = ['Primary', 'Secondary'] as const
export type WeaponSlots = [WeaponSlot, WeaponSlot]

const EMPTY_SLOT: WeaponSlot = { type: '', trait: '' }
export const isSlotSet = (w: WeaponSlot) => !!(w.type || w.trait)
const slotFits = (w: WeaponSlot, skill: Skill) =>
  (!!w.type && skill.tags.includes(w.type)) || (!!w.trait && skill.tags.includes(w.trait))

export interface Filters {
  tags: string[]
  /** Role id; decides which skills are free. Doesn't hide any skills. Comes from the active saved group. */
  role: string
  weapons: WeaponSlots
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
  role: DEFAULT_ROLE,
  weapons: [EMPTY_SLOT, EMPTY_SLOT],
  mode: 'any',
  includeUntagged: false,
  categories: [],
  costs: [],
  unlockTypes: [],
  query: '',
  sort: 'match',
}

/** Clears the Filters panel (tags, category...). Keeps the search, your weapons and the match and sort settings. */
export const clearFilters = (f: Filters): Filters => ({
  ...DEFAULT_FILTERS,
  query: f.query,
  role: f.role,
  weapons: f.weapons,
  mode: f.mode,
  includeUntagged: f.includeUntagged,
  sort: f.sort,
})

/** Everything a skill can match on: picked tags, then filled weapon slots. */
export const pickedTags = (f: Filters): string[] => [
  ...f.tags,
  ...WEAPON_SLOT_NAMES.filter((_, i) => isSlotSet(f.weapons[i])),
]

/** Tags to highlight on cards: picked tags, your guns' types and traits, and "Should be" tags for picked categories. */
export const highlightedTags = (f: Filters): string[] => [
  ...f.tags,
  ...f.weapons.flatMap((w) => [w.type, w.trait]).filter(Boolean),
  ...f.categories.map(shouldBeTag),
]

/** How many choices in the Filters panel are in effect. The search box lives elsewhere and isn't counted. */
export const activeFilterCount = (f: Filters) =>
  f.tags.length + f.categories.length + f.costs.length + f.unlockTypes.length

export interface Result {
  skill: Skill
  /** Picked tags this skill has, including weapon slot names it fits. */
  matched: string[]
}

const byName = (a: Result, b: Result) => a.skill.name.localeCompare(b.skill.name)

/** Cost sorts use what the skill costs you, so a role's free skills sort as 0. */
const sorter = (f: Filters): ((a: Result, b: Result) => number) => {
  const cost = (r: Result) => effectiveCost(r.skill, f.role)
  return {
    match: (a: Result, b: Result) => b.matched.length - a.matched.length || byName(a, b),
    name: byName,
    cost: (a: Result, b: Result) => cost(a) - cost(b) || byName(a, b),
    costDesc: (a: Result, b: Result) => cost(b) - cost(a) || byName(a, b),
    category: (a: Result, b: Result) => a.skill.category.localeCompare(b.skill.category) || byName(a, b),
  }[f.sort]
}

/** An empty list means "no restriction". */
const allows = <T,>(picked: T[], v: T) => !picked.length || picked.includes(v)

/** Which picked tags and weapon slots a skill has, whether or not the filters keep it. */
export function matchSkill(skill: Skill, f: Filters): Result {
  return {
    skill,
    matched: [
      ...skill.allTags.filter((t) => f.tags.includes(t)),
      ...WEAPON_SLOT_NAMES.filter((_, i) => slotFits(f.weapons[i], skill)),
    ],
  }
}

const queryWords = (query: string) => query.trim().toLowerCase().split(/\s+/).filter(Boolean)

/** Every search word appears in the name (or an alias), description, unlock text or tags. */
function hasWords(skill: Skill, words: string[]) {
  const hay = [skill.name, ...skill.aliases, skill.text, skill.unlock.text, ...skill.allTags].join(' ').toLowerCase()
  return words.every((w) => hay.includes(w))
}

/** Whether a skill matches the search box. False when the search is empty. */
export function matchesQuery(skill: Skill, query: string) {
  const words = queryWords(query)
  return words.length > 0 && hasWords(skill, words)
}

export function filterSkills(skills: Skill[], f: Filters): Result[] {
  const words = queryWords(f.query)
  const k = pickedTags(f).length

  return skills
    .map((skill) => matchSkill(skill, f))
    .filter(({ skill, matched }) => {
      if (k) {
        const ok = f.mode === 'all' ? matched.length === k : matched.length > 0
        // "No tags" means none from the game: our derived and "Should be" tags don't count
        if (!ok && !(f.includeUntagged && !skill.tags.length)) return false
      }
      // A miscategorized skill also counts under the category it should be
      if (f.categories.length && ![skill.category, ...skill.shouldBeCategories].some((c) => f.categories.includes(c))) return false
      if (!allows(f.costs, skill.cost)) return false
      if (!allows(f.unlockTypes, skill.unlock.type)) return false
      if (words.length && !hasWords(skill, words)) return false
      return true
    })
    .sort(sorter(f))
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
