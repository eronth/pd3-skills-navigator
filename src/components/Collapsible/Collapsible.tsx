import { useId, type ReactNode } from 'react'
import { useSectionOpen } from '../../lib/useSectionOpen'
import './Collapsible.css'

interface Props {
  /** Stable key for remembering open/closed state. */
  id: string
  title: string
  /** "panel" is a top-level box with an h2; "group" is a subsection with an h3. */
  variant: 'panel' | 'group'
  defaultOpen?: boolean
  /** Short status next to the title, e.g. "3 active". Most useful while collapsed. */
  summary?: ReactNode
  /** Hide the summary while open, when the body already shows the same thing. */
  summaryOnlyWhenClosed?: boolean
  /** Put the summary on its own line under the title, for summaries too long to sit beside it. */
  summaryBelow?: boolean
  /** A button beside the title that doesn't toggle the section, e.g. "Reset filters". */
  action?: ReactNode
  children: ReactNode
}

/** Accordion section: the title is a button that shows or hides the body. */
export function Collapsible(props: Props) {
  const { id, title, variant, defaultOpen = true, summary, summaryOnlyWhenClosed, summaryBelow, action, children } = props
  const [open, toggle] = useSectionOpen(id, defaultOpen)
  const bodyId = useId()
  const Heading = variant === 'panel' ? 'h2' : 'h3'

  return (
    <section className={`collapsible ${variant}` + (summaryBelow ? ' summary-below' : '')}>
      <div className="collapsible-header">
        <Heading>
          <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={toggle}>
            <span className="chevron" aria-hidden="true" />
            <span className="title">{title}</span>
            {summary && !(open && summaryOnlyWhenClosed) && <span className="summary">{summary}</span>}
          </button>
        </Heading>
        {action}
      </div>
      <div id={bodyId} className="collapsible-body" hidden={!open}>
        {children}
      </div>
    </section>
  )
}
