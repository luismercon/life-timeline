# Life timeline

Draws a person's life as a transit map. Each track (where you lived, where you studied, where you worked) is a line, and all lines share one time scale, so you can see side by side what was going on in any month. Landmarks, such as the birth of a child, are drawn as lines across all tracks.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run dev
```

Then open the address it prints.

## Use it

It opens with a sample life. Use **Open JSON**, or drop a file anywhere on the page, to see your own. **Download sample** gives you a file to start from. It is in the **…** menu.

- **Create:** fill in a form instead of writing JSON. **Download JSON** saves it as a file that you can open later, and **Show on timeline** opens it right away. Landmarks come with a set of emoji to choose from. The browser keeps a half-filled form.
- **Direction:** time runs from left to right on computers and tablets, and from top to bottom on phones. You can switch at any time.
- **Zoom:** it starts with the whole life on screen. Zoom in to see single months.
- **Any month:** point at it, and the sign at the bottom shows what was going on in every track.
- **Details:** click a period or a landmark to see its dates, location and description.
- **Dark theme:** it follows the setting of your device. The button at the end of the header switches between light and dark, and the browser remembers your choice. Dark track colours are drawn a little lighter there, so that they stay visible.
- **Help:** the question mark in the header opens a page that explains the whole app, with a picture of every sign on the map.

## Your data

There is no server behind the app. Your file stays in your browser, which remembers it until you choose **Back to sample** in the **…** menu. What you type in the form is kept separately, until you choose **Clear form**.

If you keep your file in this project, put it in `src/data/`. Git ignores everything there except the sample, so you will not publish your life by accident.

## JSON format

```json
{
  "person": { "name": "Kari Nordmann" },
  "landmarks": [
    {
      "title": "Daughter born",
      "date": "2017-01",
      "emoji": "👶",
      "location": "Berlin, Germany",
      "description": "Three weeks early, on a snowy morning."
    }
  ],
  "tracks": [
    {
      "name": "Living",
      "color": "#0B5FD9",
      "periods": [
        {
          "title": "Trondheim",
          "start": "1998-08",
          "end": "2009-06",
          "location": "Trondheim, Norway",
          "description": "A yellow house in Heimdal."
        },
        { "title": "Bergen", "start": "2009-08" }
      ]
    }
  ]
}
```

| Field | Required | Meaning |
|---|---|---|
| `person.name` | yes | Shown as the heading |
| `tracks[].name` | yes | Name of the line |
| `tracks[].color` | no | Hex colour such as `#0B5FD9`. Left out, the line gets one from a built-in set |
| `periods[].title` | yes | Shown on the line |
| `periods[].start` | yes | First month, as `YYYY-MM` |
| `periods[].end` | no | Last month, as `YYYY-MM`. Left out, the period is still going on |
| `periods[].location` | no | Shown when you click the period |
| `periods[].description` | no | Shown when you click the period |
| `landmarks` | no | Moments that matter across your whole life, rather than periods |
| `landmarks[].title` | yes | Shown beside the years, where the line starts |
| `landmarks[].date` | yes | The month it happened, as `YYYY-MM` |
| `landmarks[].emoji` | no | One emoji for the marker. Left out, the marker is a star |
| `landmarks[].location` | no | Shown when you click the landmark |
| `landmarks[].description` | no | Shown when you click the landmark |

How dates are drawn:

- The end month counts. `"start": "2014-07", "end": "2014-07"` is one month long.
- If one period ends in the month the next one starts, that month is drawn as part of the next one.
- Periods that overlap within a track are drawn side by side.
- The track named `Living` cannot have overlaps, since nobody lives in two places at once. Moving within a month is fine: one home can end in the month the next one starts.
- Months with nothing between two periods are drawn as a dotted line.
- A landmark's line runs through the middle of its month.
- When landmarks are too close together for all their names, some names are shortened or hidden until you zoom in. On a phone held upright, the vertical view shows only the markers.

If a file has mistakes, the app lists all of them and keeps showing the timeline you had.

## Development

Built with Vite, React and TypeScript.

```
npm test         # unit tests
npm run lint     # code checks
npm run build    # type check, then a production build in dist/
```

The build is a static site with no server code. `CLAUDE.md` explains how the code is organised.
