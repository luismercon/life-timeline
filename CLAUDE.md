# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

A static single-page app (Vite, React, TypeScript) that draws a person's life from a JSON file as a transit map: one line per track, all on a shared time scale, with landmarks as lines across every track. There is no backend, and the user's data never leaves the browser. The JSON format is documented in `README.md`.

## Commands

```
npm run dev                                  # dev server
npm run build                                # type check, then production build to dist/
npm run lint                                 # oxlint
npm test                                     # all unit tests, once
npx vitest run src/model/layout.test.ts      # one test file
npx vitest run -t "changeover"               # tests whose name matches
npx tsc -b                                   # type check only
```

## Rules the product depends on

- **The month is the smallest unit.** A `Month` is an integer, `year * 12 + month - 1` (`src/model/month.ts`). Do not bring in `Date` or day arithmetic for positions: February would become shorter than January, and a month would no longer be 1/12 of a year.
- **Length is strictly proportional.** A period is drawn exactly `months * pxPerMonth` long. When something does not fit (labels, stations, click targets), shrink or hide that thing and never stretch the period.
- **The end month is included in the JSON but excluded in the layout.** `Period.end` is the last month of the period, or null while ongoing. `Span.end`, and so `PlacedPeriod.end`, is the first month after it.
- **A landmark has a month but no length.** It is drawn at the middle of its month and never moved to make room. When landmarks crowd, change the row of the marker or hide the name instead.
- **Personal timelines stay private.** Git ignores everything in `src/data/` except `sample-life.json`. Do not commit those files or copy from them into the sample, tests or docs.

## Architecture

Data flows one way: JSON text → `parseLife` (`src/model/schema.ts`) → `layoutLife` (`src/model/layout.ts`) → components. `src/model/` is free of React and the DOM, and holds the unit tests.

**Orientation is a projection, not a second layout.** Everything is described as a `Box`: `main`/`length` along time, `cross`/`breadth` across tracks. `place()` in `src/model/geometry.ts` turns that into x and y. New things on the timeline should be sized as a `Box` and passed through `place()`. What does differ per orientation lives in `src/components/metrics.ts` (lane sizes, strip sizes) and under the `.horizontal` and `.vertical` classes in `src/index.css`.

**Layout decisions** in `layout.ts`:
- Overlapping periods go to the first free lane, and an interchange marker joins them to the lane above.
- If one period ends in the month another starts, that changeover month goes to the newcomer. Exception: when the earlier period is only that one month, both are drawn in parallel.

**Landmark placement** lives in `landmarks.ts`, which works on plain pixel positions:
- `landmarkRows` picks a row for each marker. `metrics.ts` calls it once for zoom 0, where landmarks are closest together, and keeps the result at every zoom, so that neither markers nor tracks jump.
- Names run along time in the horizontal view and across it in the vertical view, so each has its own rule for what fits: `roomAfterMarker` and `namesBesideMarkers`.

**Zoom is stored as 0 to 1, not as pixels.** 0 always means "fit the whole life", whatever the window size or orientation. `pxPerMonthAt` converts it.

**Scroll position is anchored to a month.** `Timeline.tsx` keeps the centre month in a ref and scrolls back to it after zooming or switching orientation. Only scrolling by the user may change the anchor, so `handleScroll` ignores the positions the component set itself.

**The help page is a second page, not a route.** `help.html` starts `src/help/`. Its pictures are drawn by the app's own components, so they follow changes to the drawing, but its text does not: update it, together with `README.md`, when a feature or the JSON format changes.

**Validation messages are part of the interface.** `schema.ts` reports every problem at once, naming the track and period ("Education, period 3 (Heimdal School): ...") or the landmark ("Landmark 2 (Daughter born): ..."). Tests assert the exact wording.
