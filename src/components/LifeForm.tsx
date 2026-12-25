import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react'
import {
  draftToJson,
  emptyDraft,
  fileNameFor,
  newLandmark,
  newPeriod,
  newTrack,
  readDraft,
  trackColor,
  withoutBlanks,
  type Draft,
  type DraftLandmark,
  type DraftPeriod,
  type DraftTrack,
} from '../model/draft'
import { EMOJI_PRESETS, pickPreset } from '../model/presets'
import { clearDraft, loadDraft, saveDraft } from '../storage'

interface Props {
  onClose: () => void
  /** Opens the finished file, as if the user had picked it. */
  onOpen: (file: File) => void
  onDownload: (json: string, fileName: string) => void
}

type FieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>

function Field({ label, value, onChange, className, ...input }: FieldProps) {
  return (
    <label className={`field ${className ?? ''}`}>
      <span>{label}</span>
      <input {...input} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

/** Browsers without a month picker show a text field, so the form of a month is spelled out. */
const MONTH = { type: 'month', placeholder: 'YYYY-MM' } as const

function Notes({ row, onChange }: {
  row: { location: string; description: string }
  onChange: (change: { location?: string; description?: string }) => void
}) {
  return (
    <>
      <Field
        label="Location (optional)"
        className="field-location"
        value={row.location}
        onChange={(location) => onChange({ location })}
      />
      <label className="field field-description">
        <span>Description (optional)</span>
        <textarea
          rows={1}
          value={row.description}
          onChange={(event) => onChange({ description: event.target.value })}
        />
      </label>
    </>
  )
}

const replaceRow = <T extends { id: number }>(rows: T[], id: number, change: Partial<T>) =>
  rows.map((row) => (row.id === id ? { ...row, ...change } : row))

const removeRow = <T extends { id: number }>(rows: T[], id: number) =>
  rows.filter((row) => row.id !== id)

export function LifeForm({ onClose, onOpen, onDownload }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const problems = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState<Draft>(() => {
    const saved = loadDraft()
    return (saved !== null && readDraft(saved)) || emptyDraft()
  })
  const [errors, setErrors] = useState<string[]>([])
  const [downloaded, setDownloaded] = useState<string | null>(null)
  /** The row that was just added, which takes the focus. */
  const [addedId, setAddedId] = useState<number | null>(null)
  /** The landmark that shows the emoji to choose from. One at a time keeps the form short. */
  const [choosingId, setChoosingId] = useState<number | null>(null)

  useEffect(() => {
    if (dialog.current?.open) return
    dialog.current?.showModal()
    document.getElementById('form-name')?.focus()
  }, [])

  useEffect(() => {
    if (errors.length > 0) problems.current?.focus()
  }, [errors])

  const change = (next: Draft) => {
    setDraft(next)
    setDownloaded(null)
    saveDraft(JSON.stringify(next))
  }
  const changeTrack = (id: number, track: Partial<DraftTrack>) =>
    change({ ...draft, tracks: replaceRow(draft.tracks, id, track) })
  const changePeriod = (track: DraftTrack, id: number, period: Partial<DraftPeriod>) =>
    changeTrack(track.id, { periods: replaceRow(track.periods, id, period) })
  const changeLandmark = (id: number, landmark: Partial<DraftLandmark>) =>
    change({ ...draft, landmarks: replaceRow(draft.landmarks, id, landmark) })

  /** The focused button goes away with its row, so the focus moves to a button that stays. */
  const focusOn = (id: string) => document.getElementById(id)?.focus()

  const finish = (deliver: (json: string, fileName: string) => void) => {
    // Blank rows go first, so that the numbers in the messages match the form.
    const tidy = withoutBlanks(draft)
    change(tidy)
    const result = draftToJson(tidy)
    setErrors(result.ok ? [] : result.errors)
    if (result.ok) deliver(result.json, fileNameFor(tidy.name))
  }

  const clear = () => {
    if (!window.confirm('Clear everything in the form? This cannot be undone.')) return
    setDraft(emptyDraft())
    setErrors([])
    setDownloaded(null)
    clearDraft()
  }

  return (
    <dialog ref={dialog} className="form" aria-labelledby="form-title" onClose={onClose}>
      <form
        noValidate
        autoComplete="off"
        onSubmit={(event) => {
          event.preventDefault()
          finish((json, fileName) => {
            onDownload(json, fileName)
            setDownloaded(fileName)
          })
        }}
      >
        <div className="form-head">
          <h2 id="form-title">Create a timeline</h2>
          <button type="button" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>

        <div className="form-body">
          <p className="form-intro">
            Fill in what you like and leave the rest. This browser keeps what you type, so you can
            close the form and carry on later.
          </p>

          <Field
            label="Name"
            id="form-name"
            className="field-name"
            value={draft.name}
            onChange={(name) => change({ ...draft, name })}
          />

          {draft.tracks.map((track, trackIndex) => {
            const name = track.name.trim() || `Track ${trackIndex + 1}`
            return (
              <section key={track.id} aria-label={name}>
                <div className="form-track">
                  <span className="form-dot" style={{ background: trackColor(trackIndex) }} />
                  <Field
                    label="Track"
                    value={track.name}
                    autoFocus={track.id === addedId}
                    onChange={(value) => changeTrack(track.id, { name: value })}
                  />
                  <button
                    type="button"
                    className="quiet"
                    aria-label={`Remove track ${name}`}
                    onClick={() => {
                      const count = track.periods.length
                      if (
                        count > 0 &&
                        !window.confirm(`Remove ${name} and everything in it?`)
                      )
                        return
                      change({ ...draft, tracks: removeRow(draft.tracks, track.id) })
                      focusOn('add-track')
                    }}
                  >
                    Remove track
                  </button>
                </div>

                {track.periods.map((period, index) => (
                  <fieldset key={period.id} className="form-row">
                    <legend>Period {index + 1}</legend>
                    <Field
                      label="Title"
                      className="field-title"
                      value={period.title}
                      autoFocus={period.id === addedId}
                      onChange={(title) => changePeriod(track, period.id, { title })}
                    />
                    <Field
                      {...MONTH}
                      label="First month"
                      value={period.start}
                      onChange={(start) => changePeriod(track, period.id, { start })}
                    />
                    <Field
                      {...MONTH}
                      label="Last month"
                      disabled={period.ongoing}
                      value={period.ongoing ? '' : period.end}
                      onChange={(end) => changePeriod(track, period.id, { end })}
                    />
                    <label className="field-ongoing">
                      <input
                        type="checkbox"
                        checked={period.ongoing}
                        onChange={(event) =>
                          changePeriod(track, period.id, { ongoing: event.target.checked })
                        }
                      />
                      Still going on
                    </label>
                    <Notes row={period} onChange={(notes) => changePeriod(track, period.id, notes)} />
                    <button
                      type="button"
                      className="quiet"
                      aria-label={`Remove ${name}, period ${index + 1}`}
                      onClick={() => {
                        changeTrack(track.id, { periods: removeRow(track.periods, period.id) })
                        focusOn(`add-${track.id}`)
                      }}
                    >
                      Remove
                    </button>
                  </fieldset>
                ))}

                <button
                  type="button"
                  id={`add-${track.id}`}
                  aria-label={`Add period to ${name}`}
                  onClick={() => {
                    const period = newPeriod()
                    setAddedId(period.id)
                    changeTrack(track.id, { periods: [...track.periods, period] })
                  }}
                >
                  Add period
                </button>
              </section>
            )
          })}

          <section>
            <button
              type="button"
              id="add-track"
              onClick={() => {
                const track = newTrack()
                setAddedId(track.id)
                change({ ...draft, tracks: [...draft.tracks, track] })
              }}
            >
              Add track
            </button>
          </section>

          <section aria-labelledby="form-landmarks">
            <h3 id="form-landmarks">Landmarks</h3>
            <p className="form-intro">
              Single moments that matter across your whole life, such as a wedding or a birth.
            </p>
            {draft.landmarks.map((landmark, index) => (
              <fieldset key={landmark.id} className="form-row">
                <legend>Landmark {index + 1}</legend>
                <Field
                  label="Title"
                  className="field-title"
                  value={landmark.title}
                  autoFocus={landmark.id === addedId}
                  onChange={(title) => changeLandmark(landmark.id, { title })}
                />
                <Field
                  {...MONTH}
                  label="Month"
                  value={landmark.date}
                  onChange={(date) => changeLandmark(landmark.id, { date })}
                />
                <Field
                  label="Emoji (optional)"
                  value={landmark.emoji}
                  onChange={(emoji) => changeLandmark(landmark.id, { emoji })}
                />
                <button
                  type="button"
                  aria-expanded={landmark.id === choosingId}
                  onClick={() => setChoosingId(landmark.id === choosingId ? null : landmark.id)}
                >
                  {landmark.id === choosingId ? 'Hide emoji' : 'Choose emoji'}
                </button>
                {landmark.id === choosingId && (
                  <div className="form-emoji" role="group" aria-label="Emoji">
                    {EMOJI_PRESETS.map((preset) => (
                      <button
                        key={preset.emoji}
                        type="button"
                        title={preset.title}
                        aria-label={preset.title}
                        aria-pressed={preset.emoji === landmark.emoji.trim()}
                        onClick={() => changeLandmark(landmark.id, pickPreset(landmark, preset))}
                      >
                        {preset.emoji}
                      </button>
                    ))}
                  </div>
                )}
                <Notes row={landmark} onChange={(notes) => changeLandmark(landmark.id, notes)} />
                <button
                  type="button"
                  className="quiet"
                  aria-label={`Remove landmark ${index + 1}`}
                  onClick={() => {
                    change({ ...draft, landmarks: removeRow(draft.landmarks, landmark.id) })
                    focusOn('add-landmark')
                  }}
                >
                  Remove
                </button>
              </fieldset>
            ))}
            <button
              type="button"
              id="add-landmark"
              onClick={() => {
                const landmark = newLandmark()
                setAddedId(landmark.id)
                setChoosingId(landmark.id)
                change({ ...draft, landmarks: [...draft.landmarks, landmark] })
              }}
            >
              Add landmark
            </button>
          </section>
        </div>

        <div className="form-foot">
          {errors.length > 0 && (
            <div ref={problems} className="form-errors" role="alert" tabIndex={-1}>
              <p>Not ready yet</p>
              <ul>
                {errors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="form-status" role="status">
            {downloaded && `${downloaded} is downloaded. Use Open JSON to open it at any time.`}
          </p>
          <div className="form-actions">
            <button type="button" className="quiet" onClick={clear}>
              Clear form
            </button>
            <button
              type="button"
              onClick={() =>
                finish((json, fileName) => {
                  onOpen(new File([json], fileName, { type: 'application/json' }))
                  dialog.current?.close()
                })
              }
            >
              Show on timeline
            </button>
            <button type="submit" className="primary">
              Download JSON
            </button>
          </div>
        </div>
      </form>
    </dialog>
  )
}
