import { WEAPON_SLOT_NAMES, type Result } from '../../lib/filter'
import './SkillCard.css'

interface Props {
  result: Result
  /** How many tags and weapon slots are picked in total, for the "2 of 3" badge. */
  pickedCount: number
  /** Tags to highlight: picked ones plus your guns' types and traits. */
  highlight: string[]
}

/** "Primary", "Secondary", "Both weapons", or nothing. */
function weaponFit(matched: string[]) {
  const fits = WEAPON_SLOT_NAMES.filter((n) => matched.includes(n))
  if (fits.length === WEAPON_SLOT_NAMES.length) return 'Both weapons'
  return fits[0] ?? null
}

export function SkillCard({ result: { skill: s, matched }, pickedCount: k, highlight }: Props) {
  const fit = weaponFit(matched)
  const tag = (t: string, derived: boolean) => (
    <span key={t} className={'tag' + (derived ? ' derived' : '') + (highlight.includes(t) ? ' picked' : '')}>
      {t}
    </span>
  )

  return (
    <article className={'skill-card' + (matched.length > 1 ? ' multi-match' : '')}>
      <header>
        <h3>{s.name}</h3>
        <span className="cost">
          {s.cost}
          <small>pts</small>
        </span>
      </header>
      <div className="tags">
        <span className="category">{s.category}</span>
        {s.tags.map((t) => tag(t, false))}
        {s.derivedTags.map((t) => tag(t, true))}
        {fit && <span className="weapon-fit">{fit}</span>}
        {k > 1 && matched.length > 0 && (
          <span className="match-badge">
            {matched.length} of {k}
          </span>
        )}
      </div>
      <p className="description">{s.description.map((p, i) => (typeof p === 'string' ? p : <b key={i}>{p.v}</b>))}</p>
      <p className="unlock">
        {s.unlock.type}: {s.unlock.text}
      </p>
    </article>
  )
}
