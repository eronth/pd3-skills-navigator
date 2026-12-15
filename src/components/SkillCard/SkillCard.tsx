import type { Result } from '../../lib/filter'
import './SkillCard.css'

interface Props {
  result: Result
  picked: string[]
}

export function SkillCard({ result: { skill: s, matched }, picked }: Props) {
  const k = picked.length
  const tag = (t: string, derived: boolean) => (
    <span key={t} className={'tag' + (derived ? ' derived' : '') + (picked.includes(t) ? ' picked' : '')}>
      {t}
    </span>
  )

  return (
    <article className={'skill-card' + (matched.length > 1 ? ' multi-match' : '')}>
      <header>
        <h3>{s.name}</h3>
        <span className="cost">
          {s.cost}
          <small>pts</small>
        </span>
      </header>
      <div className="tags">
        <span className="category">{s.category}</span>
        {s.tags.map((t) => tag(t, false))}
        {s.derivedTags.map((t) => tag(t, true))}
        {k > 1 && matched.length > 0 && (
          <span className="match-badge">
            {matched.length} of {k}
          </span>
        )}
      </div>
      <p className="description">{s.description.map((p, i) => (typeof p === 'string' ? p : <b key={i}>{p.v}</b>))}</p>
      <p className="unlock">
        {s.unlock.type}: {s.unlock.text}
      </p>
    </article>
  )
}
