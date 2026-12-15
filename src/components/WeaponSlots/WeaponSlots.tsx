import { WEAPON_TRAITS, WEAPON_TYPES } from '../../data/skills'
import { isSlotSet, WEAPON_SLOT_NAMES, type WeaponSlot, type WeaponSlots as Slots } from '../../lib/filter'
import { Collapsible } from '../Collapsible/Collapsible'
import './WeaponSlots.css'

interface Props {
  weapons: Slots
  onChange: (weapons: Slots) => void
  defaultOpen: boolean
}

const EMPTY: WeaponSlot = { type: '', trait: '' }

/** Your two guns, each a type and a trait. Each filled slot matches like one picked tag. */
export function WeaponSlots({ weapons, onChange, defaultOpen }: Props) {
  const setSlot = (i: number, patch: Partial<WeaponSlot>) =>
    onChange(weapons.map((w, j) => (j === i ? { ...w, ...patch } : w)) as Slots)
  const filled = weapons.filter(isSlotSet).length

  return (
    <Collapsible
      id="panel:weapons"
      title="Your Weapons"
      variant="panel"
      defaultOpen={defaultOpen}
      summary={filled > 0 && (filled === 1 ? '1 weapon' : `${filled} weapons`)}
      action={
        <button type="button" className="text-button" onClick={() => onChange([EMPTY, EMPTY])} disabled={!filled}>
          Clear
        </button>
      }
    >
      <div className="weapon-slots">
        {WEAPON_SLOT_NAMES.map((name, i) => (
          <fieldset key={name}>
            <legend>{name}</legend>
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
        A weapon skill applies to a gun with either of its tags. Pick "All" in Match and Sort to see skills that fit
        both guns.
      </p>
    </Collapsible>
  )
}
