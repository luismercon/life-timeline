import type { ReactNode } from 'react'
import { Timeline } from '../components/Timeline'
import sampleJson from '../data/sample-life.json?raw'
import { LINE_COLORS } from '../model/color'
import { layoutLife } from '../model/layout'
import { currentMonth } from '../model/month'
import { parseLife } from '../model/schema'
import { useTheme } from '../useTheme'
import { EXAMPLE_JSON } from './example'
import { Figure, type FigurePeriod } from './Figure'

const [BLUE, RED, GREEN, ORANGE, PURPLE, TEAL] = LINE_COLORS

const SECTIONS = [
  ['overview', 'What you are looking at'],
  ['signs', 'Reading the map'],
  ['exploring', 'Moving around'],
  ['your-life', 'Making your own'],
  ['format', 'The JSON file'],
  ['problems', 'When a file is refused'],
  ['privacy', 'Where your data is'],
] as const

interface Sign {
  id: string
  name: string
  text: string
  color: string
  periods: FigurePeriod[]
  landmark?: { title: string; month: string; emoji: string }
}

const SIGNS: Sign[] = [
  {
    id: 'period',
    name: 'Period',
    text: 'A stretch of line is one period, such as a home or a job. A circle marks its first month. Neighbours differ a little in shade. The length is exact: two years are twice as long as one.',
    color: BLUE,
    periods: [
      ['Oslo', '2008-01', '2011-12'],
      ['Bergen', '2012-01', '2015-12'],
    ],
  },
  {
    id: 'ongoing',
    name: 'Still going on',
    text: 'An arrow means that the period has not ended. It reaches the current month and grows as time passes.',
    color: GREEN,
    periods: [['Bakery', '2008-01', null]],
  },
  {
    id: 'end',
    name: 'The end of a line',
    text: 'A crossbar means that the period ended and nothing on that line followed.',
    color: RED,
    periods: [['University', '2008-01', '2013-06']],
  },
  {
    id: 'gap',
    name: 'Nothing in between',
    text: 'Dots join two periods with empty months between them.',
    color: ORANGE,
    periods: [
      ['Choir', '2008-01', '2010-06'],
      ['Theatre', '2013-01', '2015-12'],
    ],
  },
  {
    id: 'overlap',
    name: 'Two at the same time',
    text: 'When periods in one track overlap, the later one branches off and runs beside the first. A black circle, or a white one in the dark theme, shows where it leaves.',
    color: PURPLE,
    periods: [
      ['Day job', '2008-01', '2015-12'],
      ['Evening school', '2010-06', '2014-06'],
    ],
  },
  {
    id: 'landmark',
    name: 'Landmark',
    text: 'A single moment that matters to your whole life. Its marker sits beside the years, and its line crosses every track. Without an emoji the marker is a star.',
    color: TEAL,
    periods: [['Berlin', '2008-01', '2015-12']],
    landmark: { title: 'Married', month: '2011-06', emoji: '💍' },
  },
]

const FIELDS: [field: string, required: boolean, meaning: string][] = [
  ['person.name', true, 'The heading of the timeline'],
  ['tracks[].name', true, 'The name of the line'],
  ['tracks[].color', false, 'A hex colour such as #0B5FD9. Without it, the app picks one'],
  ['periods[].title', true, 'Shown on the line'],
  ['periods[].start', true, 'First month, as YYYY-MM'],
  ['periods[].end', false, 'Last month, as YYYY-MM. Without it, the period is still going on'],
  ['periods[].location', false, 'Shown when you click the period'],
  ['periods[].description', false, 'Shown when you click the period'],
  ['landmarks', false, 'The list of landmarks'],
  ['landmarks[].title', true, 'Shown beside the marker'],
  ['landmarks[].date', true, 'The month it happened, as YYYY-MM'],
  ['landmarks[].emoji', false, 'One emoji for the marker. Without it, the marker is a star'],
  ['landmarks[].location', false, 'Shown when you click the landmark'],
  ['landmarks[].description', false, 'Shown when you click the landmark'],
]

const sample = parseLife(sampleJson)
/** Without the last track, so that the rest fits on phones too. */
const overview = sample.ok
  ? layoutLife({ ...sample.life, tracks: sample.life.tracks.slice(0, 4) }, currentMonth())
  : null

function Section({ id, children }: { id: (typeof SECTIONS)[number][0]; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{SECTIONS.find(([other]) => other === id)![1]}</h2>
      {children}
    </section>
  )
}

export function Help() {
  useTheme() // Follows the device, as the timeline does.

  return (
    <div className="help">
      <header>
        <div className="title">
          <h1>Help</h1>
          <p>Life timeline</p>
        </div>
        <a className="help-back" href="/">
          Go to the timeline
        </a>
      </header>

      <div className="help-page">
        <nav aria-label="On this page">
          <ul>
            {SECTIONS.map(([id, title]) => (
              <li key={id}>
                <a href={`#${id}`}>{title}</a>
              </li>
            ))}
          </ul>
        </nav>

        <main>
          <Section id="overview">
            <p>
              This app draws a life as a transit map. Each part of life, such as homes, schools or
              jobs, is a line called a <strong>track</strong>. All tracks share one time scale, so
              you can see side by side what was going on in any month.
            </p>
            {overview && (
              <figure>
                <div className="help-overview" inert>
                  <Timeline
                    layout={overview}
                    orientation="horizontal"
                    zoom={0}
                    selectedId={null}
                    onSelect={() => {}}
                  />
                </div>
                <figcaption>
                  Part of the sample life. From top to bottom: the years, the landmarks, one line per
                  track, and the sign with everything that was going on in one month.
                </figcaption>
              </figure>
            )}
          </Section>

          <Section id="signs">
            <ul className="help-signs">
              {SIGNS.map(({ id, name, text, ...figure }) => (
                <li key={id}>
                  <Figure id={id} {...figure} />
                  <div>
                    <h3>{name}</h3>
                    <p>{text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p>
              The shaded bands in the background only help you follow the years. Names that do not
              fit are shortened or hidden. Zoom in to bring them back, or click the period.
            </p>
          </Section>

          <Section id="exploring">
            <dl>
              <dt>See one month</dt>
              <dd>
                Point anywhere on the timeline. The sign at the bottom lists what was going on in
                every track that month. On a touch screen, tap a month or slide a finger along the
                years.
              </dd>
              <dt>See the details</dt>
              <dd>
                Click a period or a landmark for its dates, location and description. While a
                period is open, the other tracks fade. Press <kbd>Esc</kbd> or <b>Close</b> to go
                back.
              </dd>
              <dt>Zoom</dt>
              <dd>
                Use the slider in the top bar, or its minus and plus buttons on wider screens. The
                month in the middle stays in the middle. <b>Fit whole life</b> shows everything
                again.
              </dd>
              <dt>Travel through time</dt>
              <dd>
                Once you have zoomed in, scroll or swipe. In the horizontal view an ordinary mouse
                wheel moves through time too, unless the tracks need it to scroll up and down.
              </dd>
              <dt>Turn the map</dt>
              <dd>
                <b>Horizontal</b> runs time from left to right, <b>Vertical</b> from top to bottom.
                Phones start vertical, everything else horizontal. On narrow screens the buttons
                show only an icon.
              </dd>
              <dt>Light or dark</dt>
              <dd>
                The app follows your device. The sun or moon at the end of the top bar switches,
                and the browser remembers your choice.
              </dd>
              <dt>Use the keyboard</dt>
              <dd>
                <kbd>Tab</kbd> moves from one landmark or period to the next, and the sign follows.{' '}
                <kbd>Enter</kbd> opens the details and <kbd>Esc</kbd> closes them.
              </dd>
            </dl>
          </Section>

          <Section id="your-life">
            <p>The app opens with a sample life. There are two ways to replace it with yours.</p>
            <h3>Fill in the form</h3>
            <p>
              Choose <b>Create</b> (the pencil) in the top bar. Add periods to each track, and
              landmarks if you like. Give every period a last month, or tick{' '}
              <b>Still going on</b>. The browser keeps a half-filled form, so you can finish it
              later.
            </p>
            <p>
              A landmark can have an emoji. Pick one from the row, or type any other in the field.
            </p>
            <ul>
              <li>
                <b>Show on timeline</b> opens the result right away.
              </li>
              <li>
                <b>Download JSON</b> saves it as a file. Do this too, so that you have a copy
                outside the browser.
              </li>
            </ul>
            <h3>Open a file</h3>
            <p>
              Choose <b>Open JSON</b>, or drop the file anywhere on the timeline. To write one
              yourself, start from <b>Download sample</b> in the <b>…</b> menu and change it in any
              text editor.
            </p>
            <p>
              <b>Back to sample</b>, in the same menu, closes your timeline and makes the browser
              forget it. The file on your computer stays.
            </p>
          </Section>

          <Section id="format">
            <p>A small but complete file looks like this:</p>
            <pre tabIndex={0}>
              <code>{EXAMPLE_JSON}</code>
            </pre>
            <div className="help-table" role="region" aria-label="Fields" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Field</th>
                    <th scope="col">Required</th>
                    <th scope="col">Meaning</th>
                  </tr>
                </thead>
                <tbody>
                  {FIELDS.map(([field, required, meaning]) => (
                    <tr key={field}>
                      <th scope="row">
                        <code>{field}</code>
                      </th>
                      <td>{required ? 'Yes' : 'No'}</td>
                      <td>{meaning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3>How dates work</h3>
            <ul>
              <li>The month is the smallest unit. There are no days.</li>
              <li>
                The last month counts: a period from <code>2014-07</code> to <code>2014-07</code>{' '}
                is one month long.
              </li>
              <li>
                If one period ends in the month the next one starts, that month is drawn as part of
                the next one.
              </li>
              <li>
                A track named <code>Living</code> cannot have overlaps, since nobody lives in two
                places at once. Moving within a month is fine.
              </li>
            </ul>
          </Section>

          <Section id="problems">
            <p>
              The app lists the mistakes it finds and keeps showing the timeline you had. Each line
              says where to look, for example:
            </p>
            <p className="help-error">
              Education, period 3 (Heimdal School): end 2004-06 is before start 2005-08
            </p>
            <p>
              Correct the file and open it again. If the message says that the file is not valid
              JSON, look for a missing comma, quote or bracket near the place it mentions.
            </p>
          </Section>

          <Section id="privacy">
            <p>
              Your timeline stays in this browser. There is no server or account behind the app,
              and nothing you open or type is uploaded.
            </p>
            <p>
              The browser remembers your file until you choose <b>Back to sample</b> or clear its
              data for this site. It does not follow you to another device: open the file there as
              well.
            </p>
            <p>
              What you typed in the form is kept separately. <b>Clear form</b>, at the bottom of the
              form, removes it.
            </p>
          </Section>
        </main>
      </div>
    </div>
  )
}
