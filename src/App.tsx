import { useCallback, useEffect, useMemo, useState } from 'react'
import { LandmarkDetail, PeriodDetail } from './components/Detail'
import { FileDrop } from './components/FileDrop'
import { LifeForm } from './components/LifeForm'
import { Timeline } from './components/Timeline'
import { Toolbar } from './components/Toolbar'
import sampleJson from './data/sample-life.json?raw'
import { layoutLife, yearsCovered } from './model/layout'
import { currentMonth } from './model/month'
import { parseLife, type Life } from './model/schema'
import { clearFile, loadFile, saveFile } from './storage'
import { startView } from './view'

interface Source {
  life: Life
  isSample: boolean
}

interface Message {
  title: string
  details: string[]
}

function sampleSource(): Source {
  const result = parseLife(sampleJson)
  if (!result.ok) throw new Error(result.errors.join('\n'))
  return { life: result.life, isSample: true }
}

function initialState(): { source: Source; message: Message | null } {
  const stored = loadFile()
  if (stored === null) return { source: sampleSource(), message: null }
  const result = parseLife(stored)
  if (result.ok) return { source: { life: result.life, isSample: false }, message: null }
  // It was fine when it was opened, but the rules for files may have changed since.
  return {
    source: sampleSource(),
    message: {
      title: 'Your timeline could not be opened again, so this is the sample',
      details: result.errors,
    },
  }
}

function download(json: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

const downloadSample = () => download(sampleJson, 'sample-life.json')

export default function App() {
  const [initial] = useState(initialState)
  const [source, setSource] = useState(initial.source)
  const [openCount, setOpenCount] = useState(0)
  const [view, setView] = useState(startView)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [message, setMessage] = useState(initial.message)
  const [formOpen, setFormOpen] = useState(false)
  const [now] = useState(() => currentMonth())

  const layout = useMemo(() => layoutLife(source.life, now), [source, now])
  const selectedTrack = layout.tracks.find((track) =>
    track.periods.some((placed) => placed.id === selectedId),
  )
  const selected = selectedTrack?.periods.find((placed) => placed.id === selectedId)
  const selectedLandmark = layout.landmarks.find((placed) => placed.id === selectedId)

  useEffect(() => {
    document.title = `${source.life.name}: life timeline`
  }, [source])

  const show = useCallback((next: Source, nextMessage: Message | null) => {
    setSource(next)
    setOpenCount((count) => count + 1)
    setView((view) => ({ ...view, zoom: 0 }))
    setSelectedId(null)
    setMessage(nextMessage)
  }, [])

  const openFile = useCallback(
    async (file: File) => {
      let json: string
      try {
        json = await file.text()
      } catch {
        setMessage({ title: `${file.name} could not be read`, details: [] })
        return
      }
      const result = parseLife(json)
      if (!result.ok) {
        setMessage({ title: `${file.name} could not be opened`, details: result.errors })
        return
      }
      const remembered = saveFile(json)
      if (!remembered) clearFile()
      show(
        { life: result.life, isSample: false },
        remembered
          ? null
          : {
              title: 'Your timeline is open, but this browser could not remember it',
              details: ['You will need to open the file again next time.'],
            },
      )
    },
    [show],
  )

  const closeDetail = useCallback(() => {
    document.getElementById(`item-${selectedId}`)?.focus({ preventScroll: true })
    setSelectedId(null)
  }, [selectedId])

  return (
    <div className="app">
      <header>
        <div className="title">
          <h1>{source.life.name}</h1>
          <p>
            {source.isSample && 'Sample life, '}
            {yearsCovered(layout)}
          </p>
        </div>
        <Toolbar
          view={view}
          onViewChange={setView}
          onOpen={openFile}
          onCreate={() => setFormOpen(true)}
          onDownloadSample={downloadSample}
          onBackToSample={
            source.isSample
              ? undefined
              : () => {
                  clearFile()
                  show(sampleSource(), null)
                }
          }
        />
      </header>

      {message && (
        <div className="message" role="alert">
          <div>
            <p>{message.title}</p>
            {message.details.length > 0 && (
              <ul>
                {message.details.map((detail, index) => (
                  <li key={index}>{detail}</li>
                ))}
              </ul>
            )}
          </div>
          <button type="button" onClick={() => setMessage(null)}>
            Dismiss
          </button>
        </div>
      )}

      <main>
        <Timeline
          key={openCount}
          layout={layout}
          orientation={view.orientation}
          zoom={view.zoom}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
        {selectedTrack && selected && (
          <PeriodDetail
            track={selectedTrack}
            placed={selected}
            orientation={view.orientation}
            onClose={closeDetail}
          />
        )}
        {selectedLandmark && (
          <LandmarkDetail
            placed={selectedLandmark}
            orientation={view.orientation}
            onClose={closeDetail}
          />
        )}
      </main>

      {formOpen && (
        <LifeForm onClose={() => setFormOpen(false)} onOpen={openFile} onDownload={download} />
      )}

      <FileDrop onFile={openFile} />
    </div>
  )
}
