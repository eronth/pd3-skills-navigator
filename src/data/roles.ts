import raw from './roles.json'
import type { Skill } from './types'

/**
 * Roles. "Novice" is the no-role default. Every other role has a unique perk
 * and makes a few skills free. freeSkills holds skill ids, checked by roles.test.ts.
 */
export interface Role {
  id: string
  name: string
  perk: { name: string; description: string } | null
  freeSkills: string[]
}

export const ROLES: Role[] = raw
export const DEFAULT_ROLE = 'novice'
export const ROLE_BY_ID = new Map(ROLES.map((r) => [r.id, r]))

export const roleOf = (id: string): Role => ROLE_BY_ID.get(id) ?? ROLE_BY_ID.get(DEFAULT_ROLE)!

export const isFree = (skill: Skill, roleId: string) => roleOf(roleId).freeSkills.includes(skill.id)

/** What the skill costs you with this role: 0 if the role makes it free. */
export const effectiveCost = (skill: Skill, roleId: string) => (isFree(skill, roleId) ? 0 : skill.cost)
