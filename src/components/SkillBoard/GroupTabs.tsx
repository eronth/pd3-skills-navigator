import { useDroppable } from '@dnd-kit/core'
import { useState, type KeyboardEvent } from 'react'
import { groupZoneId } from './zones'
import { addGroup, deleteGroup, updateGroup, type SavedGroup, type SavedGroups } from '../../lib/savedSkills'

interface Props {
  state: SavedGroups
  onChange: (s: SavedGroups) => void
  /** A card is being dragged, so tabs show they accept drops. */
  receiving: boolean
}

/**
 * One pill per saved group. Click a group to make it active (new saves go there);
 * click the active one, or double-click any, to rename it in place. Dropping a card on
 * a tab saves it to that group.
 */
export function GroupTabs({ state, onChange, receiving }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null)

  const remove = (g: SavedGroup) => {
    const n = g.skills.length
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
  const { setNodeRef, isOver } = useDroppable({ id: groupZoneId(group.id) })
  const className =
    'group-tab' + (active ? ' active' : '') + (receiving ? ' receiving' : '') + (receiving && isOver ? ' over' : '')

  return (
    <div ref={setNodeRef} className={className}>
      {editing ? (
        <RenameInput initial={group.name} onDone={onRename} />
      ) : (
        <button
          type="button"
          className="group-select"
          aria-pressed={active}
          onClick={onSelect}
          onDoubleClick={onEdit}
          title={active ? 'Click to rename' : 'Make active: new saves go here'}
        >
          <span className="group-name">{group.name}</span>
          <span className="group-count">{group.skills.length}</span>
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

/** Sized to its text; Enter or leaving saves, Escape cancels. */
function RenameInput({ initial, onDone }: { initial: string; onDone: (name: string) => void }) {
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
      className="group-rename"
      value={draft}
      size={Math.max(draft.length, 3)}
      maxLength={40}
      aria-label="Group name"
      autoFocus
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={onKeyDown}
      onBlur={() => finish(draft)}
    />
  )
}
