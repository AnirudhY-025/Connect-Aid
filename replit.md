# ConnectAid AI

AI-powered Emergency Response & Dispatch Ecosystem — users report emergencies via text or voice, Gemini AI triages and categorizes them, and real nearby responders (hospitals, police, fire) are found on a live interactive map using free OpenStreetMap data.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/connectaid run dev` — run the frontend (port 21236)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite 7 + Wouter + Tailwind 4 + framer-motion + Recharts
- Map: Leaflet.js + OpenStreetMap tiles (completely free, no API key)
- API: Express 5 + pino logging
- AI: Google Gemini 2.5 Flash (`@google/genai`)
- Responder lookup: Overpass API (OpenStreetMap) — free
- Geocoding: Nominatim — free
- Storage: In-memory (MemStorage) — no database needed

## Where things live

- `artifacts/connectaid/` — React + Vite frontend (preview path `/`)
- `artifacts/api-server/` — Express API (routes at `/api`)
- `artifacts/api-server/src/lib/gemini.ts` — Gemini AI emergency triage
- `artifacts/api-server/src/lib/overpass.ts` — Overpass API for finding hospitals/police/fire
- `artifacts/api-server/src/lib/nominatim.ts` — Free reverse geocoding
- `artifacts/api-server/src/lib/storage.ts` — In-memory alert storage
- `artifacts/api-server/src/routes/emergency.ts` — AI analysis & responder routes
- `artifacts/api-server/src/routes/alerts.ts` — Incident CRUD routes
- `artifacts/connectaid/src/pages/emergency.tsx` — Main emergency reporting flow
- `artifacts/connectaid/src/pages/responder.tsx` — EOC dashboard (auto-refreshes every 5s)
- `artifacts/connectaid/src/pages/dashboard.tsx` — Analytics with Recharts
- `artifacts/connectaid/src/components/LeafletMap.tsx` — Free Leaflet map component

## Architecture decisions

- **No Google Maps** — replaced with Leaflet + OpenStreetMap + Overpass API (zero cost, no API key)
- **In-memory storage** — avoids DATABASE_URL dependency; fast and simple for emergency context
- **Direct fetch() calls** — no OpenAPI codegen since this is a port from an existing hackathon app
- **Gemini structured output** — `responseMimeType: "application/json"` for reliable JSON parsing
- **Overpass API** — queries OpenStreetMap real POI data for hospitals/police/fire stations near user

## Product

- **Report Emergency**: Type or speak an emergency, pick a category (Medical/Police/Fire/Road Accident/Disaster), hit Analyze — Gemini AI returns severity score (0–100), priority (Critical/High/Medium/Low), recommended services, first aid instructions, and assessment
- **Live Map**: Interactive Leaflet map shows user location + nearby responders with emoji markers, distance, and ETA
- **Create Incident**: One-click creates a tracked alert that appears in EOC Dashboard
- **EOC Dashboard**: Real-time (5s poll) incident board with status lifecycle: Active → Accepted → On The Way → Arrived → Resolved
- **Analytics**: Bar chart (by category), pie chart (by status), daily volume trends via Recharts
- **Incident History**: Searchable/filterable list of all incidents with expandable timeline details

## User preferences

_None yet — add explicit instructions here._

## Gotchas

- Overpass API has occasional rate limits; responder results may be empty in low-coverage areas
- GEMINI_API_KEY must be set in environment secrets for AI triage to work
- In-memory storage resets on server restart — alerts do not persist across restarts
- Leaflet CSS is loaded dynamically via `import("leaflet/dist/leaflet.css")` inside the map component to avoid SSR issues

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
