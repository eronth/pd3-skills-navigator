import { useState, type ReactNode } from 'react'
import { roleOf } from '../../data/roles'
import { SKILL_BY_ID, SKILLS } from '../../data/skills'
import { activeGroup, groupSkills, importGroup, type SavedGroups } from '../../lib/savedSkills'
import { formatGroup, parseGroup, parsedCount } from '../../lib/shareGroup'

interface Props {
  state: SavedGroups
  onChange: (s: SavedGroups) => void
  /** Another action for the start of the row, e.g. "New section". */
  leading?: ReactNode
}

/**
 * Copy the active group as readable text, or paste one in as a new group.
 * Kept out of the URL on purpose: the text works in any chat and survives edits.
 */
export function GroupShare({ state, onChange, leading }: Props) {
  const group = activeGroup(state)
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle')
  const [pasting, setPasting] = useState(false)
  const [draft, setDraft] = useState('')

  const skillsOf = (ids: string[]) => ids.map((id) => SKILL_BY_ID.get(id)!)
  const text = formatGroup(
    group.name,
    skillsOf(group.skills),
    group.role,
    group.sections.map((sec) => ({ name: sec.name, skills: skillsOf(sec.skills) })),
  )
  const savedCount = groupSkills(group).length
  const parsed = parseGroup(draft, SKILLS)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('copied')
      setTimeout(() => setStatus('idle'), 1500)
    } catch {
      // Clipboard blocked: show the text, selected, for copying by hand
      setStatus('manual')
    }
  }

  const closePaste = () => {
    setPasting(false)
    setDraft('')
  }

  const add = () => {
    onChange(importGroup(state, parsed.name, parsed.skills, parsed.role, parsed.sections))
    closePaste()
  }

  const n = parsedCount(parsed)
  const unknown = parsed.unknown.length

  return (
    <div className="group-share">
      <div className="group-share-actions">
        {leading && <div className="group-share-leading">{leading}</div>}
        <button type="button" className="text-button" onClick={copy} disabled={!savedCount}>
          {status === 'copied' ? 'Copied' : `Copy "${group.name}" to share`}
        </button>
        <button
          type="button"
          className="text-button"
          aria-expanded={pasting}
          onClick={() => (pasting ? closePaste() : setPasting(true))}
        >
          {pasting ? 'Cancel paste' : 'Paste a shared group'}
        </button>
      </div>

      {status === 'manual' && (
        <div className="group-share-box">
          <p className="hint">Copying was blocked. Select this text and copy it yourself:</p>
          <textarea readOnly value={text} rows={Math.min(savedCount + group.sections.length * 2 + 2, 10)} autoFocus onFocus={(e) => e.currentTarget.select()} />
          <button type="button" className="text-button" onClick={() => setStatus('idle')}>
            Done
          </button>
        </div>
      )}

      {pasting && (
        <div className="group-share-box">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={6}
            autoFocus
            placeholder={'Paste a group someone shared, or type skill names, one per line'}
            aria-label="Shared group text"
          />
          <div className="group-share-footer">
            <p className="hint" aria-live="polite">
              {draft.trim() &&
                `${n} ${n === 1 ? 'skill' : 'skills'} found` +
                  (parsed.name ? ` for "${parsed.name}"` : '') +
                  (parsed.role ? `, as ${roleOf(parsed.role).name}` : '') +
                  (unknown ? ` · not recognized: ${parsed.unknown.slice(0, 3).join(', ')}${unknown > 3 ? ` and ${unknown - 3} more` : ''}` : '')}
            </p>
            <button type="button" className="group-share-add" onClick={add} disabled={!n}>
              Add as new group
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
