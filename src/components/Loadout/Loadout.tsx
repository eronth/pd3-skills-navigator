import { DEFAULT_ROLE, ROLES } from '../../data/roles'
import { WEAPON_TRAITS, WEAPON_TYPES } from '../../data/skills'
import { isSlotSet, WEAPON_SLOT_NAMES, type Filters, type WeaponSlot, type WeaponSlots } from '../../lib/filter'
import { Collapsible } from '../Collapsible/Collapsible'
import './Loadout.css'

type LoadoutState = Pick<Filters, 'role' | 'weapons'>

interface Props extends LoadoutState {
  onChange: (patch: Partial<LoadoutState>) => void
  defaultOpen: boolean
  /** The saved group the role belongs to. */
  groupName: string
}

const EMPTY: WeaponSlot = { type: '', trait: '' }

/**
 * "Your Role and Weapons". The role makes some skills free; each filled weapon
 * slot matches like one picked tag. Neither hides skills on its own.
 */
export function Loadout({ role, weapons, onChange, defaultOpen, groupName }: Props) {
  const setSlot = (i: number, patch: Partial<WeaponSlot>) =>
    onChange({ weapons: weapons.map((w, j) => (j === i ? { ...w, ...patch } : w)) as WeaponSlots })
  const filled = weapons.filter(isSlotSet).length
  const hasRole = role !== DEFAULT_ROLE

  const summary = [
    hasRole && ROLES.find((r) => r.id === role)?.name,
    filled > 0 && (filled === 1 ? '1 weapon' : `${filled} weapons`),
  ].filter(Boolean)

  return (
    <Collapsible
      // Key kept from when this was only "Your Weapons", so remembered open/closed state carries over
      id="panel:weapons"
      title="Your Role and Weapons"
      variant="panel"
      defaultOpen={defaultOpen}
      summary={summary.length > 0 && summary.join(' · ')}
      // The dropdowns show the same thing while open
      summaryOnlyWhenClosed
      summaryBelow
      action={
        <button
          type="button"
          className="text-button"
          onClick={() => onChange({ role: DEFAULT_ROLE, weapons: [EMPTY, EMPTY] })}
          disabled={!filled && !hasRole}
        >
          Clear
        </button>
      }
    >
      <div className="loadout">
        <label className="loadout-label" htmlFor="loadout-role">
          Role <span className="loadout-group">for {groupName}</span>
        </label>
        <select id="loadout-role" value={role} onChange={(e) => onChange({ role: e.target.value })}>
          {ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.id === DEFAULT_ROLE ? `${r.name} (no role)` : r.name}
            </option>
          ))}
        </select>

        {WEAPON_SLOT_NAMES.map((name, i) => (
          <fieldset key={name}>
            <legend className="loadout-label">{name}</legend>
            <select
              aria-label={`${name} weapon type`}
              value={weapons[i].type}
              onChange={(e) => setSlot(i, { type: e.target.value })}
            >
              <option value="">Any type</option>
              {WEAPON_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <select
              aria-label={`${name} weapon trait`}
              value={weapons[i].trait}
              onChange={(e) => setSlot(i, { trait: e.target.value })}
            >
              <option value="">Any trait</option>
              {WEAPON_TRAITS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </fieldset>
        ))}
      </div>
      <p className="hint">
        A role makes some skills free; each saved group keeps its own. A weapon skill applies to a gun with either of its tags; pick "All" in Match
        and Sort to see skills that fit both guns.
      </p>
    </Collapsible>
  )
}
