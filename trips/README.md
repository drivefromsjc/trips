# Trip files

`index.html?trip=<id>` loads `trips/<id>.yaml` and renders it. Add a trip by dropping a new YAML file here — no code changes.

Examples: `index.html?trip=south-west` · `index.html?trip=monterey-weekend`
(Serve the folder over http, e.g. `python3 -m http.server`; browsers block `fetch` from `file://`.)

Ids may contain letters, numbers, `-` and `_`. With no `?trip=` the page opens `south-west`.

## Schema

```yaml
id: my-trip                 # optional, defaults to the file name
title: Page / tab title     # required
description: Meta description
themeColor: '#101d20'
startDate: '2026-12-19'     # required, YYYY-MM-DD. Day N = startDate + N-1
brand: {name: Brand, icon: ✳}
footer: Footer tagline
hero:
  eyebrow: A family road trip
  headline: [Line one, '*emphasised* line two']   # *em*, **bold**, [link](https://…) allowed
  summary: Intro paragraph
  cta: Button label ↓
  image: {url: …, alt: …, credit: …}
stats:                      # optional; defaults to day count + overnight stops
  - {value: '12', label: Days exploring}
sections:                   # optional overrides: route | itinerary | essentials → {eyebrow, title, intro}
photos: {fallback: url, fallbackCredit: text}   # used when Wikimedia Commons has no match
map:
  center: [lng, lat]
  zoom: 4
  style: https://tiles.openfreemap.org/styles/liberty   # optional
  overview: {origin: …, destination: …, waypoints: [...]}  # "whole trip" Google Maps link (or {url: …})
checklist:                  # {date} is replaced by the date of `day` (1-based)
  - {text: 'Book tickets ({date})', day: 3}
  - {text: Download offline maps}
links: [{label: …, url: …}]
notes: ['Markdown-lite paragraph']   # optional extra notes in "Official links & notes"
legacyStorage: {start: oldKey, checklist: oldKey}   # optional: adopt localStorage keys from an older version

places:                     # every name used in `route` / day `route` must exist here
  Place Name:
    coords: [lat, lng]
    kind: overnight | stop | via    # via = line vertex only, no marker on the overview map
route: [Place, Place, …]    # optional; defaults to all day routes joined

days:
  - title: …
    region: …
    subtitle: …
    from: Start town
    to: Overnight town
    distance: ~260 mi
    drive: 5–6 hr including stops
    image: Wikimedia Commons search phrase
    imageFallback: url      # optional, per-day
    weather:
      label: Shown after the °C values
      place: Free-form note (not displayed)
      coords: [lat, lng]    # used for sunrise/sunset + weather
      tz: America/Phoenix   # IANA time zone for that location
      normals: {high: 58, low: 39}   # °F; offline fallback while the date is in the planned month
    directions: {origin: …, destination: …, waypoints: [...]}   # or {url: …}
    route: [Place, Place]   # ordered place names drawn on the map for this day
    tip: Travel note
    stops:
      - {time: 9:00 AM, title: …, desc: …, tag: Drive|Break|Food|Highlight|Reservation|…, loc: …}
```

`Highlight` and `Reservation` tags are emphasised. Validation errors (missing fields, unknown place names, bad dates) are shown on the page.
