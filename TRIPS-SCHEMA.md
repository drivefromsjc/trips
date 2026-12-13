# Trip file schema

Each trip is one file: `public/trips/<id>.yaml`. It appears on the landing page automatically and is
served at `/trips/<id>`. The file name is the trip id (letters, numbers, `-`, `_`).

**Editor validation and autocomplete:** [trip.schema.yaml](trip.schema.yaml) is a JSON Schema for these files. Trip files
already point at it with a first-line `# yaml-language-server: $schema=../../trip.schema.yaml` comment (VS Code with the
YAML extension). In JetBrains IDEs, map the schema to `public/trips/*.yaml` under Settings → Languages & Frameworks →
Schemas and DTDs → JSON Schema Mappings. Keep it in sync when you change `src/lib/tripSchema.js` or add a field.

Run `npm run validate` to check every trip. The same checks run in CI and in `npm run build`, so a broken
file can't be deployed. In the browser, problems are listed on the trip page.

Values are plain YAML. Dates (`2026-12-19`) don't need quotes. Text fields marked *markup* accept
`*italic*`, `**bold**` and `[label](https://url)`; everything else is shown as plain text.

## Schema

```yaml
id: my-trip                 # optional; must equal the file name if given
title: Page / tab title     # required
draft: true                 # optional; hides the trip from the landing page (still reachable by URL)
card:                       # optional landing-page card overrides (defaults come from hero/description)
  title: Shorter card title
  summary: One or two sentences
  image: https://…          # defaults to hero.image.url, then photos.fallback
  imageAlt: …
  tags: [Family, National parks]
description: Meta description
themeColor: '#101d20'
startDate: 2026-12-19       # required, YYYY-MM-DD. Day N = startDate + N-1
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
notes: ['Paragraph with *markup*']   # optional extra notes in "Official links & notes"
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
