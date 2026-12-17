import { SortableContext, useSortable } from '@dnd-kit/sortable'
import { useState, type KeyboardEvent, type PointerEventHandler } from 'react'
import { addGroup, deleteGroup, groupPoints, groupSkills, updateGroup, type SavedGroup, type SavedGroups } from '../../lib/savedSkills'
import { groupZoneId } from './zones'

interface Props {
  state: SavedGroups
  onChange: (s: SavedGroups) => void
  /** A card is being dragged, so tabs show they accept drops. */
  receiving: boolean
}

/**
 * One pill per saved group. Click a group to make it active (new saves go there);
 * click the active one, or double-click any, to rename it in place. Dropping a card on
 * a tab saves it to that group; dragging a tab reorders the groups.
 *
 * Reordering moves the groups for real while dragging (see SkillBoard's onDragMove),
 * so the tabs reflow with their real widths; the dragged one shows as a faded slot
 * and a GroupPill follows the pointer. No sortable transforms: they assume equal sizes.
 */
export function GroupTabs({ state, onChange, receiving }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null)

  const remove = (g: SavedGroup) => {
    const n = groupSkills(g).length
    if (n && !confirm(`Delete "${g.name}" and its ${n} saved ${n === 1 ? 'skill' : 'skills'}?`)) return
    onChange(deleteGroup(state, g.id))
  }

  const add = () => {
    const next = addGroup(state)
    onChange(next)
    setEditingId(next.activeId)
  }

  return (
    <div className="group-tabs" role="toolbar" aria-label="Saved groups">
      {/* No-op strategy: nothing slides, the list itself reorders */}
      <SortableContext items={state.groups.map((g) => groupZoneId(g.id))} strategy={() => null}>
      {state.groups.map((g) => (
        <GroupTab
          key={g.id}
          group={g}
          active={g.id === state.activeId}
          editing={g.id === editingId}
          receiving={receiving}
          canDelete={state.groups.length > 1}
          onSelect={() => (g.id === state.activeId ? setEditingId(g.id) : onChange({ ...state, activeId: g.id }))}
          onEdit={() => {
            onChange({ ...state, activeId: g.id })
            setEditingId(g.id)
          }}
          onRename={(name) => {
            setEditingId(null)
            if (name && name !== g.name) onChange(updateGroup(state, g.id, { name }))
          }}
          onDelete={() => remove(g)}
        />
      ))}
      </SortableContext>
      <button type="button" className="group-add" onClick={add} aria-label="New group" title="New group">
        +
      </button>
    </div>
  )
}

interface TabProps {
  group: SavedGroup
  active: boolean
  editing: boolean
  receiving: boolean
  canDelete: boolean
  onSelect: () => void
  onEdit: () => void
  /** Called with the trimmed new name, or "" to keep the old one. */
  onRename: (name: string) => void
  onDelete: () => void
}

function GroupTab({ group, active, editing, receiving, canDelete, onSelect, onEdit, onRename, onDelete }: TabProps) {
  // Sortable among the tabs, and a drop target for skill cards (same id)
  const { setNodeRef, listeners, isDragging, isOver } = useSortable({
    id: groupZoneId(group.id),
    disabled: editing,
  })
  const className =
    'group-tab' +
    (active ? ' active' : '') +
    (receiving ? ' receiving' : '') +
    (receiving && isOver ? ' over' : '') +
    (isDragging ? ' dragging' : '')

  return (
    <div
      ref={setNodeRef}
      className={className}
      data-group-id={group.id}
      // Pointer only: Enter and Space keep clicking the tab instead of starting a keyboard drag
      onPointerDown={listeners?.onPointerDown as PointerEventHandler | undefined}
    >
      {editing ? (
        <RenameInput initial={group.name} onDone={onRename} />
      ) : (
        <button
          type="button"
          className="group-select"
          aria-pressed={active}
          onClick={onSelect}
          onDoubleClick={onEdit}
          title={`${groupSkills(group).length} ${groupSkills(group).length === 1 ? 'skill' : 'skills'} · ` + (active ? 'click to rename, drag to reorder' : 'click to make active, drag to reorder')}
        >
          <span className="group-name">{group.name}</span>
          <span className="group-count">{groupPoints(group)} pts</span>
        </button>
      )}
      {active && canDelete && !editing && (
        <button type="button" className="group-delete" onClick={onDelete} aria-label={`Delete ${group.name}`} title="Delete group">
          ×
        </button>
      )}
    </div>
  )
}

/** A static copy of a tab: what follows the pointer while one is dragged. */
export function GroupPill({ group, active }: { group: SavedGroup; active: boolean }) {
  return (
    <div className={'group-tab lifted' + (active ? ' active' : '')}>
      <span className="group-select">
        <span className="group-name">{group.name}</span>
        <span className="group-count">{groupPoints(group)} pts</span>
      </span>
    </div>
  )
}

/** Sized to its text; Enter or leaving saves, Escape cancels. */
export function RenameInput(props: { initial: string; onDone: (name: string) => void; className?: string; label?: string }) {
  const { initial, onDone, className = 'group-rename', label = 'Group name' } = props
  const [draft, setDraft] = useState(initial)
  const [done, setDone] = useState(false)
  const finish = (name: string) => {
    if (done) return
    setDone(true)
    onDone(name.trim())
  }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') finish(draft)
    else if (e.key === 'Escape') finish('')
  }
  return (
    <input
      className={className}
      value={draft}
      size={Math.max(draft.length, 3)}
      maxLength={40}
      aria-label={label}
      autoFocus
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={onKeyDown}
      onBlur={() => finish(draft)}
    />
  )
}
