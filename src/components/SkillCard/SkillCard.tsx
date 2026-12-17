import type { CSSProperties, HTMLAttributes, Ref } from 'react'
import { CARD_TAG_LABELS, SHOULD_BE, shouldBeTag } from '../../data/skills'
import { WEAPON_SLOT_NAMES, type Result } from '../../lib/filter'
import './SkillCard.css'

/** What a drag-and-drop wrapper hands the card (see SkillBoard). */
export interface DragBindings {
  nodeRef: Ref<HTMLElement>
  handleRef: Ref<HTMLButtonElement>
  handleProps: HTMLAttributes<HTMLButtonElement>
  style?: CSSProperties
  isDragging: boolean
}

interface Props {
  result: Result
  /** How many tags and weapon slots are picked in total, for the "2 of 3" badge. */
  pickedCount: number
  /** Tags to highlight: picked ones plus your guns' types and traits. */
  highlight: string[]
  saved: boolean
  onToggleSave: () => void
  /** A saved skill the current filters would hide. */
  outsideFilters?: boolean
  /** A saved skill that matches the search box. */
  searchMatch?: boolean
  drag?: DragBindings
  /** Rendered as the floating copy under the pointer while dragging. */
  overlay?: boolean
  /** Name of the selected role, if it makes this skill free. */
  freeWith?: string
}

/** "Primary", "Secondary", "Both weapons", or nothing. */
function weaponFit(matched: string[]) {
  const fits = WEAPON_SLOT_NAMES.filter((n) => matched.includes(n))
  if (fits.length === WEAPON_SLOT_NAMES.length) return 'Both weapons'
  return fits[0] ?? null
}

export function SkillCard(props: Props) {
  const { result: { skill: s, matched }, pickedCount: k, highlight, saved, onToggleSave, outsideFilters, searchMatch, drag, overlay, freeWith } = props
  const fit = weaponFit(matched)
  // "Should be" tags explain themselves on hover
  const tip = (t: string) => (s.shouldBeCategories.some((c) => shouldBeTag(c) === t) ? SHOULD_BE[s.id]?.why : undefined)
  const tag = (t: string, derived: boolean) => (
    <span key={t} title={tip(t)} className={'tag' + (derived ? ' derived' : '') + (highlight.includes(t) ? ' picked' : '')}>
      {CARD_TAG_LABELS[t] ?? t}
    </span>
  )
  const classes = [
    'skill-card',
    searchMatch && 'search-match',
    matched.length > 1 && 'multi-match',
    outsideFilters && 'outside-filters',
    drag?.isDragging && 'dragging',
    overlay && 'overlay',
  ]

  return (
    <article ref={drag?.nodeRef} style={drag?.style} className={classes.filter(Boolean).join(' ')}>
      <header>
        {drag && (
          <button
            type="button"
            ref={drag.handleRef}
            className="drag-handle"
            aria-label={`Drag ${s.name}`}
            title={saved ? 'Drag to reorder, or out to unsave' : 'Drag to your saved skills'}
            {...drag.handleProps}
          >
            <GripIcon />
          </button>
        )}
        <h3>{s.name}</h3>
        {freeWith ? (
          // Free with the role: the usual price, struck through
          <span className="cost free" title={`Free with ${freeWith}`}>
            <s>
              {s.cost}
              <small>pts</small>
            </s>
            <span className="visually-hidden">, free with {freeWith}</span>
          </span>
        ) : (
          <span className="cost">
            {s.cost}
            <small>pts</small>
          </span>
        )}
        <button
          type="button"
          className="save-button"
          aria-pressed={saved}
          aria-label={saved ? `Unsave ${s.name}` : `Save ${s.name}`}
          title={saved ? 'Unsave' : 'Save'}
          onClick={onToggleSave}
        >
          <StarIcon />
        </button>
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

/** Six dots: the usual "you can drag this" mark. */
const GripIcon = () => (
  <svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true">
    {[3, 8, 13].flatMap((y) => [2, 8].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="currentColor" />))}
  </svg>
)

/** Outline star; CSS fills it when saved. */
const StarIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path
      d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  </svg>
)
