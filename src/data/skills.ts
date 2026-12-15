import raw from './skills.json'
import type { RawSkill, Skill, TagGroup } from './types'

/**
 * Tags the game doesn't show, inferred from descriptions.
 * Add a rule here to make a new one filterable. filter.test.ts pins
 * which skills each rule catches, so a new scrape that changes wording shows up there.
 */
export const DERIVED_TAGS: [name: string, test: RegExp][] = [
  // "gain 25 Adrenaline", "give you 20 Adrenaline", "receive Adrenaline", "All Adrenaline you gain increases"
  ['Grants Adrenaline', /\b(gain|give you|receive) (\d+ )?adrenaline\b|\badrenaline you gain\b/i],
  // Raises dodge chance. Excludes skills that only react to a dodge.
  ['Grants Dodge', /\bdodge chance\b|\bchance to dodge\b|% dodge\b/i],
  ['Grants Runtime', /\bgain \d+ runtime\b/i],
  ['Works Unmasked', /\bunmasked\b/i],
  // Penetrating or stripping enemy armor. "Penetrate armor" alone is left out: Ricochet uses it to say it doesn't.
  ['Enemy Armor', /\barmor penetration\b|\b(enemy|enemies|enemy's)\b[^.]*\barmor\b|\barmor layer/i],
  // Your own armor plates.
  ['Your Armor', /\barmor plates?\b|\barmor regeneration\b|\brestores armor\b|\bresistant armor\b/i],
];

/**
 * Skills the game files under the wrong category. Keyed by skill id; each gets a
 * "Should be: <category>" tag and also shows up when filtering on that category.
 * Hand-maintained: the game data itself is wrong here, so no rule can find these.
 */
export const SHOULD_BE: Record<string, { category: string; why: string }> = {
  pd3_skill_perk_high_marks: {
    category: 'Survival',
    why: 'Listed as Cunning, but its effect is damage reduction for you and your crew.',
  },
};

export const shouldBeTag = (category: string) => `Should be: ${category}`;

export function enrich(s: RawSkill): Skill {
  const text = s.description
    .map((p) => (typeof p === 'string' ? p : p.v))
    .join('');
  const shouldBeCategories = SHOULD_BE[s.id] ? [SHOULD_BE[s.id].category] : [];
  const derivedTags = [
    ...DERIVED_TAGS.filter(([, re]) => re.test(text)).map(([n]) => n),
    ...shouldBeCategories.map(shouldBeTag),
  ];
  return { ...s, text, derivedTags, allTags: [...s.tags, ...derivedTags], shouldBeCategories }
};

export const SKILLS: Skill[] = (raw as RawSkill[]).map(enrich)
export const SKILL_BY_ID = new Map(SKILLS.map((s) => [s.id, s]))

export const WEAPON_TYPES = ['Assault Rifle', 'SMG', 'Shotgun', 'LMG', 'Marksman', 'Pistol', 'Revolver'];
export const WEAPON_TRAITS = ['Versatile', 'Brutal', 'Wild', 'Precision', 'Tactical', 'Close Quarters', 'Lethal'];

const KNOWN_GROUPS: TagGroup[] = [
  { label: 'Weapon type', tags: WEAPON_TYPES },
  { label: 'Weapon trait', tags: WEAPON_TRAITS },
  { label: 'Throwable', tags: ['Frag Grenade', 'Flashbang Grenade', 'Shock Grenade', 'Smoke Grenade', 'Throwing Knife', 'Snitch'] },
  { label: 'Deployable', tags: ['Ammo Bag', 'Medic Bag', 'Armor Bag', 'Sentry Turret', 'Snowy'] },
  { label: 'Tool/Gadget', tags: ['ECM Jammer', 'Bola Wrangler'] },
];

/** Tag groups for the filter UI. Tags no group lists (e.g. new ones from a game update) land in "Other". */
export function buildTagGroups(skills: Skill[]): TagGroup[] {
  const known = new Set(KNOWN_GROUPS.flatMap((g) => g.tags));
  const present = new Set(skills.flatMap((s) => s.tags));
  const groups = KNOWN_GROUPS.map((g) => ({ ...g, tags: g.tags.filter((t) => present.has(t)) }));
  const other = [...present].filter((t) => !known.has(t)).sort();

  if (other.length) {
    groups.push({ label: 'Other', tags: other });
  }
  groups.push({ label: 'Hidden, from descriptions', tags: DERIVED_TAGS.map(([n]) => n), derived: true });
  // "Should be" tags get no group of their own: picking the category they belong in finds them.
  return groups.filter((g) => g.tags.length);
};

export const TAG_GROUPS = buildTagGroups(SKILLS);
export const DERIVED_TAG_NAMES = new Set(DERIVED_TAGS.map(([n]) => n));

const uniqSorted = <T,>(xs: T[]) => [...new Set(xs)].sort();
export const CATEGORIES = uniqSorted(SKILLS.map((s) => s.category));
export const COSTS = uniqSorted(SKILLS.map((s) => s.cost)).sort((a, b) => a - b);
export const UNLOCK_TYPES = uniqSorted(SKILLS.map((s) => s.unlock.type));

export const TAG_COUNTS: Record<string, number> = Object.fromEntries(
  TAG_GROUPS
    .flatMap((g) => g.tags)
    .map((t) => [t, SKILLS.filter((s) => s.allTags.includes(t)).length]),
);
