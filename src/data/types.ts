/** A run of description text, or a highlighted number like "25%". */
export type DescriptionPart = string | { v: string }

export interface RawSkill {
  id: string
  name: string
  category: string
  cost: number
  tags: string[]
  description: DescriptionPart[]
  unlock: { type: string; text: string }
}

export interface Skill extends RawSkill {
  /** Plain-text description, for search. */
  text: string
  /** Tags we infer from the description; the game doesn't show these. */
  derivedTags: string[]
  /** Official and derived tags together. */
  allTags: string[]
  /** Categories it works as despite the game listing it elsewhere (see SHOULD_BE in skills.ts). */
  shouldBeCategories: string[]
  /** Other names it's searched by (see ALIASES in skills.ts). Never shown. */
  aliases: string[]
}

export interface TagGroup {
  label: string
  tags: string[]
  derived?: boolean
}
