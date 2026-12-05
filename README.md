# Fachfinder — live DHL Packstation lockers

> **Unofficial.** This project is not affiliated with, endorsed or supported by DHL or Deutsche Post DHL Group.
> It reads DHL's public location finder, which is undocumented and has no API contract — it can change or stop
> working at any time. All trademarks belong to their owners.

![Fachfinder results board](docs/screenshot-board.png)

Fachfinder shows which DHL Packstations near you have free **S / M / L / XL** compartments **right now**, lets
you filter by the size you actually need, and learns from history when a given station is usually free.

No accounts, no tracking: favorites live in your browser, and a shared location is used for one search and
never stored.

## Features

- **Live board** — search by postcode, address or station number (`20537 175`, `20537-175` or `1-20537175`),
  or press **Use my location** and let the browser geolocate you.
- **Map + cards** — every nearby Packstation with its free compartments per size, colour-coded, plus distance,
  address, capacity and a Google Maps **Navigate** link.
- **Size filter** — *Needs at least: Any S M L XL* keeps only the stations with a free compartment of that size
  and points out the nearest one. The filter is part of the URL (`?q=20537&size=m`), so a filtered view can be
  bookmarked or shared.
- **Station pages** — each station has its own URL, e.g. `/station/1-20537175`. Bookmark the one that is your
  nearest or favourite.
- **Favorites** — a star on any card; stored in `localStorage`, no sign-up.
- **History and best times** — free counts are snapshotted every 15 minutes, and a station page turns them into
  a weekday × time-of-day grid plus a sentence like *"M lockers are usually free Tue mornings"*. Insights appear
  once a station has at least 20 snapshots.

![Packstation detail page](docs/screenshot-station.png)

## Data source — DHL's public endpoints

All station data comes from the same endpoints the DHL website uses. Nothing is scraped from HTML, and the
browser never calls DHL directly: every request goes through server code in `src/lib/dhl.server.ts`, which is
the only file that needs changing if DHL ever moves the API.

| Purpose | Endpoint |
| --- | --- |
| Search nearby stations | `GET https://www.dhl.de/int-postfinder/webservice/rest/v1/nearbySearch?address=<text>` |
| One station, incl. live availability | `GET https://www.dhl.de/int-postfinder/webservice/rest/v1/locationByPrimaryKeyPF/<key>` |

- A station **key** is `1-<postcode><3-digit station number>`, so `1-20537175` is Packstation **175** in
  postcode **20537**. Parsing lives in `src/lib/dhl.ts`.
- `nearbySearch` answers with `{ pfLocations: [...] }`; rows with `locationType === "PACKSTATION"` are kept.
- A station row carries the address, map position, opening hours, total compartments, per-weekday busyness and
  `liveStatus.freeCompartmentsS / M / L / Xl` — the numbers behind the board.

**Be gentle with it.** There is no published rate limit and no key, so the app polls availability at most every
2 minutes, and the history job runs every 15 minutes. If you fork this, keep it a lookup tool rather than a
scraper, and cache what you fetch.

## How it is put together

```text
browser  ──►  server functions (src/lib/*.functions.ts)  ──►  src/lib/dhl.server.ts  ──►  DHL
   │
   └──►  /api/public/jobs/snapshot  (every 15 min)  ──►  snapshots table
```

- `src/lib/dhl.server.ts` — the only place that talks to DHL.
- `src/lib/dhl.ts` — station types, key parsing, size constants.
- `src/lib/filter.ts` — pure helpers behind the size filter and the totals bar.
- `src/lib/insights.ts` — pure "best time" functions, Berlin time slots, covered by `src/test/insights.test.ts`.
- `snapshots` and `tracked_stations` — server-only tables with row-level security on and no anonymous or
  authenticated grants; the board reads DHL live, not the database.
- `src/routes/station.$key.tsx` — the detail page for one station.

## Development

```sh
bun install
bun run dev        # http://localhost:8080
bun run lint       # ESLint + Oxlint (strict)
bunx vitest run    # unit tests
```

The app runs on TanStack Start (React, Vite) with Tailwind CSS, Leaflet + OpenStreetMap for the map and
Recharts for the history chart. Availability history is stored in Postgres through Lovable Cloud; `.env` holds
only the project id and the public (publishable) key — no secret keys.

## Contributing

Issues and pull requests are welcome. Useful places to start: the open items in `roadmap.md`, the DHL response
shape in `src/lib/dhl.ts`, and the insight rules in `src/lib/insights.ts`. Please add a test for behaviour
changes and run `bun run lint` and `bunx vitest run` before opening a pull request.

## License

MIT — see [LICENSE](LICENSE).
