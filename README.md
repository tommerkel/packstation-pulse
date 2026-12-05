# Fachfinder — live DHL Packstation lockers

Unofficial, open-source web app that shows free S/M/L/XL compartments at DHL Packstations in Germany, right now — plus "best time" insights from history.

## Features
- Search by postcode, address or station number (e.g. `20537 175`)
- Map of nearby Packstations with live free compartments per size
- Favorites (saved in your browser)
- History snapshots every 15 minutes and a weekday × time-of-day availability grid ("M lockers are usually free Tue mornings")

## Data source
DHL's public location finder:
- `GET https://www.dhl.de/int-postfinder/webservice/rest/v1/nearbySearch?address=<text>`
- `GET https://www.dhl.de/int-postfinder/webservice/rest/v1/locationByPrimaryKeyPF/1-<zip><station>` → includes `liveStatus.freeCompartmentsS/M/L/Xl`

This project is not affiliated with DHL. Be gentle with the API.

## Stack
TanStack Start, React, Tailwind CSS, Leaflet + OpenStreetMap, Recharts, Postgres (Lovable Cloud).

## Development
```sh
bun install
bun run dev
bunx vitest run
```
