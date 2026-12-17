import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useState, type ReactNode } from 'react'
import { effectiveCost, isFree, roleOf } from '../../data/roles'
import { SKILL_BY_ID } from '../../data/skills'
import { highlightedTags, matchSkill, pickedTags, type Filters, type Result } from '../../lib/filter'
import { moveSkill, saveSkill, unsaveSkill } from '../../lib/savedSkills'
import { Collapsible } from '../Collapsible/Collapsible'
import { RoleSummary } from '../RoleSummary/RoleSummary'
import { SkillCard } from '../SkillCard/SkillCard'
import './SkillBoard.css'

/**
 * The saved-skills section and the results grid, with drag and drop between them:
 * drag into Saved to save (dropping on a saved card inserts it there), drag within
 * Saved to reorder, drag back to the results to unsave. The star button does the
 * same without dragging.
 */

const SAVED_ZONE = 'zone:saved'
const RESULTS_ZONE = 'zone:results'
const isZone = (id: UniqueIdentifier) => id === SAVED_ZONE || id === RESULTS_ZONE

/** Prefer the card under the pointer, then the zone under it; keyboard drags have no pointer, so fall back to nearest. */
const collisions: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  const cards = hits.filter((h) => !isZone(h.id))
  if (cards.length) return cards
  return hits.length ? hits : closestCenter(args)
}

const nameOf = (id: UniqueIdentifier) => SKILL_BY_ID.get(String(id))?.name ?? 'skill'
const announcements: Announcements = {
  onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
  onDragOver: ({ active, over }) =>
    over ? `${nameOf(active.id)} is over ${isZone(over.id) ? (over.id === SAVED_ZONE ? 'saved skills' : 'the skill list') : nameOf(over.id)}.` : undefined,
  onDragEnd: ({ active, over }) => (over ? `Dropped ${nameOf(active.id)}.` : `${nameOf(active.id)} returned.`),
  onDragCancel: ({ active }) => `Cancelled dragging ${nameOf(active.id)}.`,
}

interface Props {
  filters: Filters
  /** Skills the filters keep, saved ones included. */
  results: Result[]
  saved: string[]
  onSavedChange: (saved: string[]) => void
  onQueryChange: (query: string) => void
  /** Shown in place of the grid when nothing matches. */
  empty: ReactNode
}

export function SkillBoard({ filters, results, saved, onSavedChange, onQueryChange, empty }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const sensors = useSensors(
    // A few pixels of movement before a drag starts, so tapping the grip doesn't count
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const savedSet = new Set(saved)
  const shown = new Set(results.map((r) => r.skill.id))
  const savedResults = saved.map((id) => matchSkill(SKILL_BY_ID.get(id)!, filters))
  const listResults = results.filter((r) => !savedSet.has(r.skill.id))

  const cardProps = (r: Result) => ({
    result: r,
    pickedCount: pickedTags(filters).length,
    highlight: highlightedTags(filters),
    saved: savedSet.has(r.skill.id),
    onToggleSave: () => onSavedChange(savedSet.has(r.skill.id) ? unsaveSkill(saved, r.skill.id) : saveSkill(saved, r.skill.id)),
    outsideFilters: savedSet.has(r.skill.id) && !shown.has(r.skill.id),
    freeWith: isFree(r.skill, filters.role) ? roleOf(filters.role).name : undefined,
  })

  function onDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null)
    if (!over) return
    const id = String(active.id)
    const target = String(over.id)
    const fromSaved = savedSet.has(id)

    if (target === RESULTS_ZONE) {
      if (fromSaved) onSavedChange(unsaveSkill(saved, id))
    } else if (target === SAVED_ZONE) {
      if (!fromSaved) onSavedChange(saveSkill(saved, id))
    } else if (savedSet.has(target)) {
      onSavedChange(fromSaved ? moveSkill(saved, id, target) : saveSkill(saved, id, target))
    }
  }

  const active = activeId ? SKILL_BY_ID.get(activeId) : undefined
  const dragging = active ? (savedSet.has(active.id) ? 'saved' : 'list') : null

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisions}
      accessibility={{ announcements }}
      onDragStart={({ active }) => setActiveId(String(active.id))}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <RoleSummary roleId={filters.role} />

      <SavedZone
        count={saved.length}
        // What the saved skills cost you: free-with-role skills count as 0
        points={savedResults.reduce((sum, r) => sum + effectiveCost(r.skill, filters.role), 0)}
        receiving={dragging === 'list'}
      >
        {saved.length ? (
          <SortableContext items={saved} strategy={rectSortingStrategy}>
            <div className="grid">
              {savedResults.map((r) => (
                <SortableCard key={r.skill.id} {...cardProps(r)} />
              ))}
            </div>
          </SortableContext>
        ) : (
          <p className="saved-empty">
            Star a skill, or drag it here by its grip,
            to keep it handy while you browse. Skills
            saved here will not be hidden by filtering.
          </p>
        )}
      </SavedZone>

      <input
        type="search"
        className="skill-search"
        value={filters.query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Search names, descriptions, unlocks"
        aria-label="Search skills"
      />

      <ResultsZone receiving={dragging === 'saved'}>
        {listResults.length ? (
          <div className="grid">
            {listResults.map((r) => (
              <DraggableCard key={r.skill.id} {...cardProps(r)} />
            ))}
          </div>
        ) : (
          empty
        )}
      </ResultsZone>

      <DragOverlay>{active && <SkillCard {...cardProps(matchSkill(active, filters))} overlay />}</DragOverlay>
    </DndContext>
  )
}

/** Collapsible saved section; the whole thing (header included) accepts drops. */
function SavedZone(props: { count: number; points: number; receiving: boolean; children: ReactNode }) {
  const { count, points, receiving, children } = props
  const { setNodeRef, isOver } = useDroppable({ id: SAVED_ZONE })
  return (
    <div ref={setNodeRef} className={'saved-zone' + (receiving ? ' receiving' : '') + (receiving && isOver ? ' over' : '')}>
      <Collapsible id="panel:saved" title="Saved skills" variant="panel" summary={count > 0 && `${count} ${count === 1 ? 'skill' : 'skills'} · ${points} pts`}>
        {children}
      </Collapsible>
    </div>
  )
}

/** The filtered list; dropping a saved card here unsaves it. */
function ResultsZone({ receiving, children }: { receiving: boolean; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: RESULTS_ZONE })
  return (
    <div ref={setNodeRef} className={'results-zone' + (receiving ? ' receiving' : '') + (receiving && isOver ? ' over' : '')}>
      {receiving && <p className="drop-hint">Drop here to unsave</p>}
      {children}
    </div>
  )
}

type CardProps = Parameters<typeof SkillCard>[0]

/** A results card that can be dragged into Saved. It stays put; the overlay follows the pointer. */
function DraggableCard(props: CardProps) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } = useDraggable({ id: props.result.skill.id })
  return (
    <SkillCard
      {...props}
      drag={{ nodeRef: setNodeRef, handleRef: setActivatorNodeRef, handleProps: { ...attributes, ...listeners }, isDragging }}
    />
  )
}

/** A saved card that can be reordered, or dragged out to unsave. */
function SortableCard(props: CardProps) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging, transform, transition } = useSortable({
    id: props.result.skill.id,
  })
  return (
    <SkillCard
      {...props}
      drag={{
        nodeRef: setNodeRef,
        handleRef: setActivatorNodeRef,
        handleProps: { ...attributes, ...listeners },
        style: { transform: CSS.Translate.toString(transform), transition },
        isDragging,
      }}
    />
  )
}
