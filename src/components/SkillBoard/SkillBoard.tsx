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
  type DragMoveEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useRef, useState, type ReactNode, type Ref } from 'react'
import { isFree, roleOf } from '../../data/roles'
import { SKILL_BY_ID } from '../../data/skills'
import { highlightedTags, matchesQuery, matchSkill, pickedTags, type Filters, type Result } from '../../lib/filter'
import { activeGroup, moveSkill, placeGroup, saveSkill, unsaveSkill, updateGroup, type SavedGroups } from '../../lib/savedSkills'
import { Collapsible } from '../Collapsible/Collapsible'
import { RoleSummary } from '../RoleSummary/RoleSummary'
import { SkillCard } from '../SkillCard/SkillCard'
import { GroupShare } from './GroupShare'
import { GroupPill, GroupTabs } from './GroupTabs'
import { groupIdOf } from './zones'
import './SkillBoard.css'

/**
 * The saved-skills section and the results grid, with drag and drop between them:
 * drag into Saved to save to the active group (dropping on a saved card inserts it
 * there, dropping on another group's tab saves it to that group), drag within Saved
 * to reorder, drag back to the results to unsave. The star button does the same
 * without dragging.
 */

const SAVED_ZONE = 'zone:saved'
const RESULTS_ZONE = 'zone:results'
const isZone = (id: UniqueIdentifier) => id === SAVED_ZONE || id === RESULTS_ZONE
const isGroupTab = (id: UniqueIdentifier) => groupIdOf(String(id)) !== null

/**
 * Dragging a group tab: no drop targets, onDragMove places it (see there).
 * Dragging a card: prefer the card under the pointer, then a group tab, then the zone;
 * keyboard drags have no pointer, so fall back to nearest.
 */
const collisions: CollisionDetection = (args) => {
  if (isGroupTab(args.active.id)) return []
  const hits = pointerWithin(args)
  const cards = hits.filter((h) => !isZone(h.id) && !isGroupTab(h.id))
  if (cards.length) return cards
  const tabs = hits.filter((h) => isGroupTab(h.id))
  if (tabs.length) return tabs
  return hits.length ? hits : closestCenter(args)
}

function announcementsFor(groups: SavedGroups): Announcements {
  const groupName = (id: UniqueIdentifier) => {
    const gid = groupIdOf(String(id))
    return gid ? `the group ${groups.groups.find((g) => g.id === gid)?.name ?? ''}` : null
  }
  const nameOf = (id: UniqueIdentifier) => groupName(id) ?? SKILL_BY_ID.get(String(id))?.name ?? 'skill'
  const overName = (id: UniqueIdentifier) => {
    if (id === SAVED_ZONE) return 'saved skills'
    if (id === RESULTS_ZONE) return 'the skill list'
    return nameOf(id)
  }
  return {
    onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${nameOf(active.id)} is over ${overName(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) => (over ? `Dropped ${nameOf(active.id)}.` : `${nameOf(active.id)} returned.`),
    onDragCancel: ({ active }) => `Cancelled dragging ${nameOf(active.id)}.`,
  }
}

interface Props {
  filters: Filters
  /** Skills the filters keep, saved ones included. */
  results: Result[]
  groups: SavedGroups
  onGroupsChange: (groups: SavedGroups) => void
  onQueryChange: (query: string) => void
  /** The search box, so the page can scroll back to it when the results change. */
  searchRef: Ref<HTMLInputElement>
  /** Shown in place of the grid when nothing matches. */
  empty: ReactNode
}

export function SkillBoard({ filters, results, groups, onGroupsChange, onQueryChange, searchRef, empty }: Props) {
  const current = activeGroup(groups)
  const saved = current.skills
  const onSavedChange = (skills: string[]) => onGroupsChange(updateGroup(groups, current.id, { skills }))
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
    searchMatch: savedSet.has(r.skill.id) && matchesQuery(r.skill, filters.query),
    freeWith: isFree(r.skill, filters.role) ? roleOf(filters.role).name : undefined,
  })

  function onDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null)
    if (!over) return
    const id = String(active.id)
    const target = String(over.id)

    // A group tab: already moved into place by onDragOver
    if (groupIdOf(id)) return
    const fromSaved = savedSet.has(id)

    if (target === RESULTS_ZONE) {
      if (fromSaved) onSavedChange(unsaveSkill(saved, id))
    } else if (target === SAVED_ZONE) {
      if (!fromSaved) onSavedChange(saveSkill(saved, id))
    } else if (groupIdOf(target)) {
      const gid = groupIdOf(target)!
      if (gid === current.id) {
        if (!fromSaved) onSavedChange(saveSkill(saved, id))
      } else {
        // Another group: add it there, leave the active group as it is
        const other = groups.groups.find((g) => g.id === gid)
        if (other && !other.skills.includes(id)) onGroupsChange(updateGroup(groups, gid, { skills: [...other.skills, id] }))
      }
    } else if (savedSet.has(target)) {
      onSavedChange(fromSaved ? moveSkill(saved, id, target) : saveSkill(saved, id, target))
    }
  }

  // Group tabs reorder live while dragged; this is the order to go back to on Escape
  const groupsBeforeDrag = useRef<SavedGroups | null>(null)
  /**
   * A dragged group tab goes before the tab under the pointer if the pointer is on its
   * left half, after it if on its right half, checked on every move with live positions.
   * Stable: once placed, the hovered tab shifts away from the pointer, keeping the same half.
   * (Tabs differ in width and wrap, so dnd-kit's slot-based sorting misplaces them.)
   */
  function onDragMove({ active, activatorEvent, delta }: DragMoveEvent) {
    const dragged = groupIdOf(String(active.id))
    if (!dragged || !(activatorEvent instanceof PointerEvent)) return
    const x = activatorEvent.clientX + delta.x
    const y = activatorEvent.clientY + delta.y
    for (const el of document.querySelectorAll<HTMLElement>('.group-tabs [data-group-id]')) {
      const id = el.dataset.groupId!
      const r = el.getBoundingClientRect()
      if (id === dragged || x < r.left || x > r.right || y < r.top || y > r.bottom) continue
      const next = placeGroup(groups, dragged, id, x > r.left + r.width / 2)
      if (next !== groups) onGroupsChange(next)
      return
    }
  }

  const active = activeId ? SKILL_BY_ID.get(activeId) : undefined
  const activeGroupId = activeId ? groupIdOf(activeId) : null
  const draggedGroup = activeGroupId ? groups.groups.find((g) => g.id === activeGroupId) : undefined
  const dragging = active ? (savedSet.has(active.id) ? 'saved' : 'list') : null

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisions}
      accessibility={{ announcements: announcementsFor(groups) }}
      onDragStart={({ active }) => {
        setActiveId(String(active.id))
        groupsBeforeDrag.current = groups
      }}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setActiveId(null)
        if (groupIdOf(activeId ?? '') && groupsBeforeDrag.current) onGroupsChange(groupsBeforeDrag.current)
      }}
    >
      <RoleSummary roleId={filters.role} />

      <SavedZone
        tabs={<GroupTabs state={groups} onChange={onGroupsChange} receiving={dragging !== null} />}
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
        <GroupShare state={groups} onChange={onGroupsChange} />
      </SavedZone>

      <div className="skill-search-box">
        <input
          ref={searchRef}
          type="search"
          className="skill-search"
          value={filters.query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search names, descriptions, unlocks"
          aria-label="Search skills"
        />
        {filters.query && (
          <button
            type="button"
            className="skill-search-clear"
            onClick={(e) => {
              onQueryChange('')
              // Back to the box, so you can type a new search straight away
              e.currentTarget.parentElement?.querySelector('input')?.focus()
            }}
            aria-label="Clear search"
            title="Clear search"
          >
            ×
          </button>
        )}
      </div>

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

      <DragOverlay>
        {active && <SkillCard {...cardProps(matchSkill(active, filters))} overlay />}
        {draggedGroup && <GroupPill group={draggedGroup} active={draggedGroup.id === groups.activeId} />}
      </DragOverlay>
    </DndContext>
  )
}

/**
 * Collapsible saved section; the whole thing (header included) accepts drops.
 * The group tabs sit in the header beside the title, or drop below it once they'd wrap.
 */
function SavedZone(props: { tabs: ReactNode; receiving: boolean; children: ReactNode }) {
  const { tabs, receiving, children } = props
  const { setNodeRef, isOver } = useDroppable({ id: SAVED_ZONE })
  return (
    <div ref={setNodeRef} className={'saved-zone' + (receiving ? ' receiving' : '') + (receiving && isOver ? ' over' : '')}>
      <Collapsible id="panel:saved" title="Saved skills" variant="panel" action={tabs}>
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
