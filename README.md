# EV Fleet Management — Frontend

Static HTML/CSS/JS frontend matching the architecture in the project
documentation (Section 3). No build step — open any `.html` file directly,
or serve the folder with any static server.

```
frontend/
├── index.html            — main landing page: platform snapshot + links into both portals
├── admin/
│   ├── dashboard.html   — Module 13: KPIs, live map, energy chart, alerts, charge rings
│   ├── fleet.html       — Modules 2/3/6: vehicle CRUD, driver assignment, charging recommendations
│   └── reports.html     — Module 14: generate & export CSV reports
├── driver/
│   ├── index.html       — Modules 1/16: login, home, charging suggestions, SOS
│   └── trip.html        — Modules 4/8: live trip map, checklist, end trip
├── css/style.css        — shared design tokens & components (dark instrument-panel theme)
├── js/
│   ├── api.js           — mock data layer with the same function signatures as the real
│   │                       FastAPI calls (FleetAPI, BatteryAPI, ChargingAPI, TripAPI, AiAPI,
│   │                       AnalyticsAPI). Set MOCK_MODE = false and point BASE_URL at your
│   │                       backend to go live.
│   ├── charts.js         — Chart.js wrappers + the "charge ring" SVG battery gauge
│   └── map.js            — lightweight SVG live-map (swap for Google Maps/OSM SDK later)
└── images/               — put icons/logo assets here
```

## Running it

Just open `index.html` in a browser — it's the entry point and links to both portals. For the fetch-based code paths to work
when you connect a real backend, serve over HTTP instead of `file://`, e.g.:

```bash
cd frontend
python3 -m http.server 8080
# visit http://localhost:8080/admin/dashboard.html
```

## Mobile vs. web

- `admin/*.html` is a desktop-first dashboard that reflows to a single column
  under ~900px (phone/tablet width) — the left icon rail hides and cards stack.
- `driver/*.html` is mobile-first: a 430px-wide app frame with a bottom tab bar,
  designed to be opened in a phone browser or wrapped in a WebView for a
  native Android/iOS shell (Capacitor, Cordova, or a simple `WebView` widget
  in Flutter/Android both work unmodified since there's no browser-only API
  used other than standard DOM/Fetch).

## Going live

Every function in `api.js` already matches the route names in
`docs/api-documentation.md` (e.g. `FleetAPI.list()` → `GET /vehicles`,
`ChargingAPI.reserve()` → `POST /charging/reserve`). Flip `MOCK_MODE` to
`false` and the pages talk to the real FastAPI backend with no other changes.
