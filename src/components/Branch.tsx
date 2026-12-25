import { place, type Orientation } from '../model/geometry'
import { branchBend } from './metrics'

interface Props {
  orientation: Orientation
  /** Where the period starts, along time. */
  main: number
  /** The lines it leaves and joins, across tracks. */
  from: number
  to: number
  /** Length of the period, which the bend stays within. */
  length: number
  line: number
  shade: 0 | 1
}

/** In the vertical view a branch crosses the names of the line it leaves, so it is thinner there. */
const THIN = 8

/** Leaves one line at the month the period starts and curves into the period's own line. */
export function Branch({ orientation, main, from, to, length, line, shade }: Props) {
  const horizontal = orientation === 'horizontal'
  const stem = Math.min(horizontal ? line : THIN, length)
  // Centred on the start under its station, or below the start to stay clear of the name above.
  const first = horizontal ? main - stem / 2 : main
  const last = main + branchBend(length, to - from)
  const outer = last - first
  const inner = outer - stem
  const near = to - line / 2
  const far = to + line / 2

  const at = (alongTime: number, across: number) => {
    const { left, top } = place(orientation, { main: alongTime, cross: across, length: 0, breadth: 0 })
    return `${left} ${top}`
  }
  const outline = [
    `M${at(first, from)}`,
    `L${at(first, far - outer)}`,
    `Q${at(first, far)} ${at(last, far)}`,
    `L${at(last, near)}`,
    `Q${at(first + stem, near)} ${at(first + stem, near - inner)}`,
    `L${at(first + stem, from)}Z`,
  ]
  return (
    <svg className="branch" data-shade={shade} aria-hidden="true">
      <path d={outline.join(' ')} />
    </svg>
  )
}
