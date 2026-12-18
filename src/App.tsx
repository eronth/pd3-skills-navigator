import { useEffect, useMemo, useRef, useState } from 'react'
import { FilterPanel } from './components/FilterPanel/FilterPanel'
import { SkillBoard } from './components/SkillBoard/SkillBoard'
import { TagBreakdown } from './components/TagBreakdown/TagBreakdown'
import { SKILL_BY_ID, SKILLS } from './data/skills'
import { filterSkills, pickedTags, type Filters } from './lib/filter'
import { DEFAULT_ROLE } from './data/roles'
import { activeGroup, groupSkills, updateGroup, useSavedGroups } from './lib/savedSkills'
import { useFilters } from './lib/useFilters'
import { useSectionOpen } from './lib/useSectionOpen'
import './App.css'

function headline(f: Filters) {
  const tags = pickedTags(f)
  const k = tags.length
  if (!k) { return 'All skills' }
  if (f.mode === 'all') { return 'Skills with ' + tags.join(' and ') }

  const orList = (
    k > 2
    ? tags.slice(0, -1).join(', ') + ' or ' + tags[k - 1]
    : tags.join(' or ')
  );
  return 'Skills with ' + orList;
}

function CopyLinkButton() {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the address bar still has the link */
      setCopyFailed(true);
      setTimeout(() => setCopyFailed(false), 1500);
    }
  }
  return (
    <button type="button" className="text-button" onClick={copy}>
      { copyFailed
        ? 'Failed to copy link...'
        : copied ? 'Link copied' : 'Copy link to this view'}
    </button>
  );
}

/** Cards three to a row, as in the game's skill screen, to compare against it. Fits to width otherwise. */
function ThreeWideButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="text-button three-wide-toggle"
      aria-pressed={on}
      onClick={onToggle}
      title="Show skills three to a row, like the in-game skill grid"
    >
      {on ? 'Fit cards to width' : 'Force Game layout (3 wide)'}
    </button>
  );
}

export default function App() {
  // Not a section, but the same remembered on/off store
  const [threeWide, toggleThreeWide] = useSectionOpen('layout:three-wide', false);
  const [storedFilters, setStoredFilters] = useFilters();
  const [groups, setGroups] = useSavedGroups(new Set(SKILL_BY_ID.keys()));
  const group = activeGroup(groups);
  const saved = groupSkills(group);

  // The role belongs to the active group: switching groups switches it, and picking one edits the group.
  const filters = useMemo(() => ({ ...storedFilters, role: activeGroup(groups).role }), [storedFilters, groups]);
  const role = filters.role;
  const setFilters = (f: Filters) => {
    if (f.role !== role) setGroups(updateGroup(groups, group.id, { role: f.role }));
    setStoredFilters({ ...f, role: DEFAULT_ROLE });
  };

  const results = useMemo(() => filterSkills(SKILLS, filters), [filters]);
  const picked = pickedTags(filters);
  const savedMatches = results.filter((r) => saved.includes(r.skill.id)).length;

  // New filters mean a new list: if you're scrolled past the search box, bring it back
  // to the top so the new results start right under it. Above it (e.g. looking at
  // Saved) nothing moves. Wide screens scroll this column; phones scroll the page.
  const resultsRef = useRef<HTMLElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const col = resultsRef.current
    const search = searchRef.current
    if (!col || !search) { return; }
    const margin = 12
    if (getComputedStyle(col).overflowY !== 'visible') {
      const top = search.getBoundingClientRect().top - col.getBoundingClientRect().top + col.scrollTop - margin
      if (col.scrollTop > top) { col.scrollTo({ top }); }
    } else {
      const top = search.getBoundingClientRect().top + window.scrollY - margin
      if (window.scrollY > top) { window.scrollTo({ top }); }
    }
  }, [storedFilters]);

  return (
    <div className="app">
      <header className="site-header">
        <h1>
          <img className="site-logo" src="/favicon.svg" alt="" />
          PAYDAY 3 Skill Navigator
        </h1>
        <p>
          Filter all {SKILLS.length} skills by weapon, gadget and hidden effects, see what your role makes free, and
          save the ones you want to track into different save groups.
        </p>
      </header>
      <div className="layout">
        <FilterPanel filters={filters} onChange={setFilters} groupName={group.name} />
        <main className={'results' + (threeWide ? ' three-wide' : '')} ref={resultsRef}>
          <div className="results-heading">
            <div>
              <h2>{headline(filters)}</h2>
              <p className="count">
                {results.length} of {SKILLS.length} skills
                {savedMatches > 0 && ` · ${savedMatches} of them in Saved`}
              </p>
            </div>
            <div className="results-actions">
              <ThreeWideButton on={threeWide} onToggle={toggleThreeWide} />
              <CopyLinkButton />
            </div>
          </div>
          <TagBreakdown results={results} tags={picked} />
          <SkillBoard
            filters={filters}
            results={results}
            groups={groups}
            onGroupsChange={setGroups}
            onQueryChange={(query) => setFilters({ ...filters, query })}
            searchRef={searchRef}
            empty={
              <p className="empty">
                {results.length
                  ? 'Every matching skill is in Saved.'
                  : 'No skills match. Try "Any picked tag", fewer filters, or clear the search.'}
              </p>
            }
          />
          <footer className="site-footer">
            <p>
              A fan-made tool, not affiliated with or endorsed by Starbreeze. PAYDAY 3 and its skill text belong to
              Starbreeze. Skill data comes from the official{' '}
              <a href="https://www.paydaythegame.com/payday3/skills/" target="_blank" rel="noreferrer">
                skills simulator
              </a>
              .
            </p>
          </footer>
        </main>
      </div>
    </div>
  )
}
