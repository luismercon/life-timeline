import { landmarksAt, periodsAt, type TimelineLayout } from '../model/layout'
import { formatMonth, type Month } from '../model/month'
import { Badge } from './Badge'
import { Marker } from './Marker'

/** The sign under the timeline: everything that was going on in one month. */
export function Board({ layout, month }: { layout: TimelineLayout; month: Month }) {
  const landmarks = landmarksAt(layout.landmarks, month)
  return (
    <section className="board" aria-label="What was happening">
      <div className="board-when" data-landmarks={landmarks.length}>
        <p className="board-month">{formatMonth(month)}</p>
        {layout.landmarks.length > 0 && (
          <ul className="board-landmarks">
            {landmarks.map(({ id, landmark }) => (
              <li key={id}>
                <Marker emoji={landmark.emoji} />
                <span>{landmark.title}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <ul className="board-tracks">
        {layout.tracks.map((track, index) => {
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
