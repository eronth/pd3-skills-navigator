import { DEFAULT_ROLE, roleOf } from '../../data/roles'
import { SKILL_BY_ID } from '../../data/skills'
import './RoleSummary.css'

/** Bold the numbers ("10%", "2") like skill descriptions do. */
const withNumbers = (text: string) =>
  text.split(/(\d+(?:\.\d+)?%?)/).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))

/**
 * The selected role in a line or two: name, perk, free skills. Novice shows too, as
 * "No bonuses", so switching between groups with and without a role doesn't shift the page.
 */
export function RoleSummary({ roleId }: { roleId: string }) {
  const role = roleOf(roleId)
  const free = role.freeSkills.map((id) => SKILL_BY_ID.get(id)?.name ?? id)

  return (
    <aside className="role-summary" aria-label="Your role">
      <strong className="role-name">{role.name}</strong>
      {role.id === DEFAULT_ROLE && <span className="label">No bonuses</span>}
      {role.perk && (
        <span>
          <span className="label">Role Perk:</span> <b>{role.perk.name}</b> – {withNumbers(role.perk.description)}
        </span>
      )}
      {free.length > 0 && (
        <span>
          <span className="label">Free:</span> <span className="free-skills">{free.join('; ')}</span>
        </span>
      )}
    </aside>
  )
}
