# Life timeline

Draws a person's life as a transit map. Each track (where you lived, where you studied, where you worked) is a line, and all lines share one time scale, so you can see side by side what was going on in any month. Landmarks, such as the birth of a child, are drawn as lines across all tracks.

## Run it

```
npm install
npm run dev
```

It opens with a sample life. Use **Open JSON**, or drop a file anywhere on the page, to see your own. **Download sample** gives you a file to start from.

Your file stays in your browser, which remembers it until you choose **Back to sample**. If you keep it in `src/data/`, git ignores it.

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
- Months with nothing between two periods are drawn as a dotted line.
- A landmark's line runs through the middle of its month.
- When landmarks are too close together for all their names, some names are shortened or hidden until you zoom in. The vertical view on a phone shows only the markers.

If a file has mistakes, the app lists all of them and keeps showing the timeline you had.
