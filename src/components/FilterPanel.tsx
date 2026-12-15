import { CATEGORIES, COSTS, TAG_COUNTS, TAG_GROUPS, UNLOCK_TYPES } from '../data/skills'
import { DEFAULT_FILTERS, toggle, type Filters, type SortKey } from '../lib/filter'
import { Chip, ChipSet } from './Chip'
import './FilterPanel.css'

interface Props {
  filters: Filters
  onChange: (f: Filters) => void
}

const SORT_LABELS: Record<SortKey, string> = {
  match: 'Most tag matches',
  name: 'Name',
  cost: 'Cost, low to high',
  costDesc: 'Cost, high to low',
  category: 'Category',
}

export function FilterPanel({ filters: f, onChange }: Props) {
  const set = (patch: Partial<Filters>) => onChange({ ...f, ...patch })

  return (
    <aside className="filter-panel">
      <section className="panel">
        <h2>
          Tags
          <button type="button" className="text-button" onClick={() => set({ tags: [] })} disabled={!f.tags.length}>
            Clear tags
          </button>
        </h2>
        {TAG_GROUPS.map((g) => (
          <div key={g.label} className="tag-group">
            <h3>{g.label}</h3>
            <div className="chip-list">
              {g.tags.map((t) => (
                <Chip
                  key={t}
                  pressed={f.tags.includes(t)}
                  count={TAG_COUNTS[t]}
                  derived={g.derived}
                  onClick={() => set({ tags: toggle(f.tags, t) })}
                >
                  {t}
                </Chip>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="panel">
        <h2>Match</h2>
        <div className="segmented-control">
          {(['any', 'all'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={f.mode === m} onClick={() => set({ mode: m })}>
              {m === 'any' ? 'Any picked tag' : 'All picked tags'}
            </button>
          ))}
        </div>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={f.includeUntagged}
            onChange={(e) => set({ includeUntagged: e.target.checked })}
          />
          Also show skills with no tags
        </label>
        <p className="hint">
          Skills matching more of your tags sort first. Each weapon skill has one type and one trait, so "All" rarely
          finds two traits together.
        </p>
      </section>

      <section className="panel">
        <h2>
          Filter
          <button type="button" className="text-button" onClick={() => onChange({ ...DEFAULT_FILTERS, sort: f.sort })}>
            Reset all
          </button>
        </h2>
        <input
          type="search"
          value={f.query}
          onChange={(e) => set({ query: e.target.value })}
          placeholder="Search names, descriptions, unlocks"
          aria-label="Search skills"
        />
        <h3>Category</h3>
        <ChipSet options={CATEGORIES} picked={f.categories} onToggle={(v) => set({ categories: toggle(f.categories, v) })} />
        <h3>Cost</h3>
        <ChipSet options={COSTS} picked={f.costs} onToggle={(v) => set({ costs: toggle(f.costs, v) })} label={(c) => `${c} pts`} />
        <h3>Unlocked by</h3>
        <ChipSet options={UNLOCK_TYPES} picked={f.unlockTypes} onToggle={(v) => set({ unlockTypes: toggle(f.unlockTypes, v) })} />
        <h3>Sort by</h3>
        <select value={f.sort} onChange={(e) => set({ sort: e.target.value as SortKey })} aria-label="Sort by">
          {Object.entries(SORT_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </section>
    </aside>
  )
}
