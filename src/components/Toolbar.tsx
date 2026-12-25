import { useRef } from 'react'
import type { Orientation } from '../model/geometry'
import type { View } from '../view'

interface Props {
  view: View
  onViewChange: (view: View) => void
  onOpen: (file: File) => void
  onDownloadSample: () => void
  /** Absent while the sample is already showing. */
  onBackToSample?: () => void
}

const ORIENTATIONS: { value: Orientation; label: string }[] = [
  { value: 'horizontal', label: 'Horizontal' },
  { value: 'vertical', label: 'Vertical' },
]

const ZOOM_STEP = 0.1

const clampZoom = (zoom: number) => Math.min(1, Math.max(0, Math.round(zoom * 100) / 100))

export function Toolbar({ view, onViewChange, onOpen, onDownloadSample, onBackToSample }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const zoomBy = (step: number) => onViewChange({ ...view, zoom: clampZoom(view.zoom + step) })

  return (
    <>
      {/* Next to the name, since these are about the file and not about the view. */}
      <div className="files">
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = '' // Lets the same file be opened again after a fix.
            if (file) onOpen(file)
          }}
        />
        <button
          type="button"
          className={onBackToSample ? undefined : 'primary'}
          onClick={() => input.current?.click()}
        >
          Open JSON
        </button>
        <button type="button" className="more" popoverTarget="more" aria-label="More file actions">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="2.5" cy="8" r="1.7" />
            <circle cx="8" cy="8" r="1.7" />
            <circle cx="13.5" cy="8" r="1.7" />
          </svg>
        </button>
        <div id="more" popover="auto" className="more-items">
          <button
            type="button"
            popoverTarget="more"
            popoverTargetAction="hide"
            onClick={onDownloadSample}
          >
            Download sample
          </button>
          {onBackToSample && (
            <button
              type="button"
              popoverTarget="more"
              popoverTargetAction="hide"
              onClick={onBackToSample}
            >
              Back to sample
            </button>
          )}
        </div>
      </div>

      <div className="controls">
        <fieldset className="toggle">
          <legend className="sr-only">Direction of time</legend>
          {ORIENTATIONS.map(({ value, label }) => (
            <label key={value}>
              <input
                type="radio"
                name="orientation"
                className="sr-only"
                checked={view.orientation === value}
                onChange={() => onViewChange({ ...view, orientation: value })}
              />
              <span className="toggle-face">
                {/* Three tracks, running the way they do in that view. */}
                <svg viewBox="0 0 16 16" aria-hidden="true" data-orientation={value}>
                  <path d="M1.5 3.5h8M4.5 8h10M2.5 12.5h7" />
                </svg>
                <span className="toggle-name">{label}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <div className="zoom">
          <label htmlFor="zoom" className="sr-only">
            Zoom
          </label>
          <button
            type="button"
            className="step"
            aria-label="Zoom out"
            disabled={view.zoom === 0}
            onClick={() => zoomBy(-ZOOM_STEP)}
          >
            <svg viewBox="0 0 18 18" aria-hidden="true">
              <path d="M4 9h10" />
            </svg>
          </button>
          <input
            id="zoom"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={view.zoom}
            onChange={(event) => onViewChange({ ...view, zoom: Number(event.target.value) })}
          />
          <button
            type="button"
            className="step"
            aria-label="Zoom in"
            disabled={view.zoom === 1}
            onClick={() => zoomBy(ZOOM_STEP)}
          >
            <svg viewBox="0 0 18 18" aria-hidden="true">
              <path d="M4 9h10M9 4v10" />
            </svg>
          </button>
          <button
            type="button"
            className="fit"
            disabled={view.zoom === 0}
            onClick={() => onViewChange({ ...view, zoom: 0 })}
          >
            Fit whole life
          </button>
        </div>
      </div>
    </>
  )
}
