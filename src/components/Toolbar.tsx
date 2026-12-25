import { useRef } from 'react'
import type { Orientation } from '../model/geometry'
import { useTheme } from '../useTheme'
import type { View } from '../view'

interface Props {
  view: View
  onViewChange: (view: View) => void
  onOpen: (file: File) => void
  onCreate: () => void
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

export function Toolbar({ view, onViewChange, onOpen, onCreate, onDownloadSample, onBackToSample }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [theme, switchTheme] = useTheme()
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
        <button type="button" className="create" title="Create a timeline" onClick={onCreate}>
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <path d="M3 15l.8-3.4L12 3.4a1.6 1.6 0 0 1 2.3 0l.3.3a1.6 1.6 0 0 1 0 2.3l-8.2 8.2L3 15Z" />
          </svg>
          <span className="create-name">Create</span>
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

        {/* In its own tab, so that the timeline stays as it is. */}
        <a
          className="help-link"
          href="/help.html"
          target="_blank"
          rel="noreferrer"
          aria-label="Help (opens in a new tab)"
          title="Help"
        >
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <circle cx="9" cy="9" r="7.4" />
            <path d="M6.9 7.2a2.1 2.1 0 1 1 3.2 1.8c-.8.5-1.1.8-1.1 1.6M9 12.9v.01" />
          </svg>
        </a>

        <button
          type="button"
          className="theme"
          aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
          title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          onClick={switchTheme}
        >
          {/* Shows what it switches to. */}
          <svg viewBox="0 0 18 18" aria-hidden="true">
            {theme === 'dark' ? (
              <path d="M9 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6M9 1.5v1.3M9 15.2v1.3M1.5 9h1.3M15.2 9h1.3M3.7 3.7l.9.9M13.4 13.4l.9.9M3.7 14.3l.9-.9M13.4 4.6l.9-.9" />
            ) : (
              <path d="M15.2 10.9A6.7 6.7 0 0 1 7.1 2.8a6.7 6.7 0 1 0 8.1 8.1Z" />
            )}
          </svg>
        </button>
      </div>
    </>
  )
}
