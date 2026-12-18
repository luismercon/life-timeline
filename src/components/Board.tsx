import { periodsAt, type PlacedTrack } from '../model/layout'
import { formatMonth, type Month } from '../model/month'
import { Badge } from './Badge'

/** The sign under the timeline: everything that was going on in one month. */
export function Board({ tracks, month }: { tracks: PlacedTrack[]; month: Month }) {
  return (
    <section className="board" aria-label="What was happening">
      <p className="board-month">{formatMonth(month)}</p>
      <ul className="board-tracks">
        {tracks.map((track, index) => {
          const titles = periodsAt(track, month).map((placed) => placed.period.title)
          return (
            <li key={index} data-empty={titles.length === 0 || undefined}>
              <Badge track={track} />
              <span className="board-text">
                <span className="board-name">{track.name}</span>
                <span className="board-title">{titles.join(' + ') || 'Nothing'}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
