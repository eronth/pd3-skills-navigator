import type { ReactNode } from 'react'
import './Chip.css'

interface Props {
  pressed: boolean
  onClick: () => void
  count?: number
  derived?: boolean
  children: ReactNode
}

export function Chip({ pressed, onClick, count, derived, children }: Props) {
  return (
    <button type="button" className={'chip' + (derived ? ' derived' : '')} aria-pressed={pressed} onClick={onClick}>
      {children}
      {count !== undefined && <span className="count">{count}</span>}
    </button>
  )
}

export function ChipSet<T extends string | number>({
  options,
  picked,
  onToggle,
  label = String,
}: {
  options: readonly T[]
  picked: T[]
  onToggle: (v: T) => void
  label?: (v: T) => string
}) {
  return (
    <div className="chip-list">
      {options.map((o) => (
        <Chip key={o} pressed={picked.includes(o)} onClick={() => onToggle(o)}>
          {label(o)}
        </Chip>
      ))}
    </div>
  )
}
