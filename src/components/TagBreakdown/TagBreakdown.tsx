import { tagBreakdown, type Result } from '../../lib/filter'
import './TagBreakdown.css'

/** Bars comparing how many shown skills each picked tag brings. Only shown with 2+ tags. */
export function TagBreakdown({ results, tags }: { results: Result[]; tags: string[] }) {
  if (tags.length < 2) return null
  const { perTag, overlap } = tagBreakdown(results, tags)
  const max = Math.max(1, ...perTag.map((r) => r.count))
  const row = (label: string, n: number, overlapRow = false) => (
    <div key={label} className={'row' + (overlapRow ? ' overlap' : '')}>
      <span>{label}</span>
      <span className="bar" style={{ width: `${(n / max) * 100}%` }} />
      <span className="value">{n}</span>
    </div>
  )
  return (
    <div className="tag-breakdown">
      {perTag.map((r) => row(r.tag, r.count))}
      {row('2 or more tags', overlap, true)}
    </div>
  )
}
