import { useEffect, useMemo, useRef, useState } from 'react'
import { FilterPanel } from './components/FilterPanel/FilterPanel'
import { SkillCard } from './components/SkillCard/SkillCard'
import { TagBreakdown } from './components/TagBreakdown/TagBreakdown'
import { SKILLS } from './data/skills'
import { filterSkills, highlightedTags, pickedTags, type Filters } from './lib/filter'
import { useFilters } from './lib/useFilters'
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
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the address bar still has the link */
    }
  }
  return (
    <button type="button" className="text-button" onClick={copy}>
      {copied ? 'Link copied' : 'Copy link to this view'}
    </button>
  );
}

export default function App() {
  const [filters, setFilters] = useFilters();
  const results = useMemo(() => filterSkills(SKILLS, filters), [filters]);
  const picked = pickedTags(filters);
  const highlight = highlightedTags(filters);

  // New filters mean a new list: start it from the top. (On phones the page
  // scrolls instead of this column, so this does nothing there.)
  const resultsRef = useRef<HTMLElement>(null)
  useEffect(() => {
    resultsRef.current?.scrollTo({ top: 0 });
  }, [filters]);

  return (
    <div className="app">
      <header className="site-header">
        <h1>PAYDAY 3 Skill Navigator</h1>
        <p>
          Pick any tags to see which of the {SKILLS.length} Skills 
          and {'<not yet implemented>'} Roles skills use them.
        </p>
      </header>
      <div className="layout">
        <FilterPanel filters={filters} onChange={setFilters} />
        <main className="results" ref={resultsRef}>
          <div className="results-heading">
            <div>
              <h2>{headline(filters)}</h2>
              <p className="count">
                {results.length} of {SKILLS.length} skills
              </p>
            </div>
            <CopyLinkButton />
          </div>
          <TagBreakdown results={results} tags={picked} />
          {results.length ? (
            <div className="grid">
              {results.map((r) => (
                <SkillCard key={r.skill.id} result={r} pickedCount={picked.length} highlight={highlight} />
              ))}
            </div>
          ) : (
            <p className="empty">No skills match. Try "Any picked tag", fewer filters, or clear the search.</p>
          )}
        </main>
      </div>
    </div>
  )
}
