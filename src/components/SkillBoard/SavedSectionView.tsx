import { useDroppable } from '@dnd-kit/core'
import type { ReactNode } from 'react'
import { SKILL_BY_ID } from '../../data/skills'
import { skillPoints, type SavedSection } from '../../lib/savedSkills'
import { RenameInput } from './GroupTabs'
import { sectionZoneId } from './zones'

interface Props {
  section: SavedSection
  /** The group's role, for the points. */
  role: string
  /** A card is being dragged, so the section shows it accepts drops. */
  receiving: boolean
  editing: boolean
  onEdit: () => void
  /** Called with the trimmed new name, or "" to keep the old one. */
  onRename: (name: string) => void
  onToggle: () => void
  onDelete: () => void
  /** The section's cards; only rendered while it's expanded. */
  children: ReactNode
}

/** Names shown on a collapsed tile before "+N more". */
const PEEK = 6

/**
 * A section of saved skills. Expanded, it's a bordered box across the whole saved grid,
 * its cards on the same columns as the rest (subgrid). Collapsed, it's a card-sized
 * tile listing what's inside. Either way, dropping a card on it moves the card in.
 */
export function SavedSectionView(props: Props) {
  const { section, role, receiving, editing, onEdit, onRename, onToggle, onDelete, children } = props
  const { setNodeRef, isOver } = useDroppable({ id: sectionZoneId(section.id) })
  const { collapsed, skills } = section
  const n = skills.length
  const names = skills.map((id) => SKILL_BY_ID.get(id)?.name ?? id)

  const className =
    'saved-section' +
    (collapsed ? ' collapsed' : '') +
    (receiving ? ' receiving' : '') +
    (receiving && isOver ? ' over' : '')

  return (
    <section ref={setNodeRef} className={className} aria-label={section.name}>
      <header className="section-header">
        <button
          type="button"
          className="section-toggle"
          aria-expanded={!collapsed}
          aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${section.name}`}
          title={collapsed ? 'Expand' : 'Collapse'}
          onClick={onToggle}
        >
          <span className="chevron" aria-hidden="true" />
        </button>
        {editing ? (
          <RenameInput initial={section.name} onDone={onRename} className="section-rename" label="Section name" />
        ) : (
          <button type="button" className="section-name" onClick={onEdit} title="Click to rename">
            {section.name}
          </button>
        )}
        <span className="section-count">
          {n} {n === 1 ? 'skill' : 'skills'} · {skillPoints(skills, role)} pts
        </span>
        <button
          type="button"
          className="section-delete"
          onClick={onDelete}
          aria-label={`Remove the section ${section.name}`}
          title="Remove section (its skills stay saved)"
        >
          ×
        </button>
      </header>

      {collapsed ? (
        <button type="button" className="section-peek" onClick={onToggle} title="Expand">
          {n ? (
            <>
              {names.slice(0, PEEK).map((name, i) => (
                <span key={skills[i]} className="peek-name">
                  {name}
                </span>
              ))}
              {n > PEEK && <span className="peek-more">+{n - PEEK} more</span>}
            </>
          ) : (
            <span className="peek-more">Empty: drop skills here</span>
          )}
        </button>
      ) : n ? (
        children
      ) : (
        <p className="section-empty">Drag skills here by their grip.</p>
      )}
    </section>
  )
}
