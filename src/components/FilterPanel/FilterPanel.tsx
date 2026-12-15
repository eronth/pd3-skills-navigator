import type { ReactNode } from 'react'
import { CATEGORIES, COSTS, TAG_COUNTS, TAG_GROUPS, UNLOCK_TYPES } from '../../data/skills'
import { activeFilterCount, clearFilters, toggle, type Filters, type SortKey } from '../../lib/filter'
import { isNarrowScreen } from '../../lib/useSectionOpen'
import { Chip, ChipSet } from '../Chip/Chip'
import { Collapsible } from '../Collapsible/Collapsible'
import { WeaponSlots } from '../WeaponSlots/WeaponSlots'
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

/** A collapsible filter group whose title shows how many of its options are picked. */
function Group({ title, picked, children }: { title: string; picked: number; children: ReactNode }) {
  return (
    <Collapsible id={`group:${title}`} title={title} variant="group" summary={picked > 0 && picked}>
      {children}
    </Collapsible>
  )
}

export function FilterPanel({ filters: f, onChange }: Props) {
  const set = (patch: Partial<Filters>) => onChange({ ...f, ...patch })
  // Panels start collapsed on phones so results are visible right away.
  const panelsOpen = !isNarrowScreen()
  const active = activeFilterCount(f)

  return (
    <aside className="filter-panel">
      {/* How results are matched and ordered: short, so it sits on top and stays in view */}
      <Collapsible
        id="panel:match"
        title="Match and Sort"
        variant="panel"
        defaultOpen={panelsOpen}
        summary={`${f.mode === 'any' ? 'Any' : 'All'} · ${SORT_LABELS[f.sort]}`}
        summaryOnlyWhenClosed
      >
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
        <label className="field-label" htmlFor="sort-by">
          Sort by
        </label>
        <select id="sort-by" value={f.sort} onChange={(e) => set({ sort: e.target.value as SortKey })}>
          {Object.entries(SORT_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
        <p className="hint">
          "All" means every picked tag and weapon. Each weapon skill has one type and one trait, so it rarely finds two
          traits together.
        </p>
      </Collapsible>

      <WeaponSlots weapons={f.weapons} onChange={(weapons) => set({ weapons })} defaultOpen={panelsOpen} />

      {/* Which skills are shown */}
      <Collapsible
        id="panel:filters"
        title="Filters"
        variant="panel"
        defaultOpen={panelsOpen}
        summary={active > 0 && `${active} active`}
        action={
          <button type="button" className="text-button" onClick={() => onChange(clearFilters(f))} disabled={!active}>
            Reset
          </button>
        }
      >
        <input
          type="search"
          value={f.query}
          onChange={(e) => set({ query: e.target.value })}
          placeholder="Search names, descriptions, unlocks"
          aria-label="Search skills"
        />

        <Group title="Category" picked={f.categories.length}>
          <ChipSet options={CATEGORIES} picked={f.categories} onToggle={(v) => set({ categories: toggle(f.categories, v) })} />
        </Group>
        <Group title="Cost" picked={f.costs.length}>
          <ChipSet
            options={COSTS}
            picked={f.costs}
            onToggle={(v) => set({ costs: toggle(f.costs, v) })}
            label={(c) => (c === 1 ? '1 pt' : `${c} pts`)}
          />
        </Group>
        <Group title="Unlocked by" picked={f.unlockTypes.length}>
          <ChipSet options={UNLOCK_TYPES} picked={f.unlockTypes} onToggle={(v) => set({ unlockTypes: toggle(f.unlockTypes, v) })} />
        </Group>

        {TAG_GROUPS.map((g) => (
          <Group key={g.label} title={g.label} picked={g.tags.filter((t) => f.tags.includes(t)).length}>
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
          </Group>
        ))}
      </Collapsible>
    </aside>
  )
}
