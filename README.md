# Chennai-FloodOps

An Agentic AI-Powered Disaster Assessment and Emergency Response System for Greater Chennai floods using satellite imagery, UAV/drone feeds, and municipal geodata with `<= 10 m` georeferencing accuracy.

---

## Problem Statement

**Agentic AI-Powered Disaster Assessment and Emergency Response System**: During severe northeast monsoon events in Chennai, emergency coordinators need rapid, accurate damage classification and resource dispatch across low-lying wards (Velachery, Mudichur, Pallikaranai, Tambaram, Adyar, Korattur) using satellite imagery, UAV/drone imagery, and geodata, while maintaining georeferencing accuracy targeted at **`<= 10 m` mean error**.

## Solution Overview

Chennai-FloodOps orchestrates five specialized autonomous agents behind a secure Node.js/Express + Gemini server proxy and a WCAG 2.1 AA React dashboard:

1. Ingests multi-source satellite, UAV, and sensor telemetry plus validated field uploads.
2. Classifies flood severity (`None`, `Minor`, `Major`, `Destroyed`) with confidence scores via Gemini (`gemini-4-hydrogen`), seamlessly activating a deterministic rule-based hydrological fallback if the API is unreachable.
3. Georeferences pixel centroids into WGS84 coordinates using Ground Control Points (GCPs) and verifies mean positional error against the `<= 10 m` target.
4. Prioritizes affected wards by severity, population density, and critical facilities (hospitals, schools, substations).
5. Allocates rescue boats, NDRF teams, and medical units, plotting evacuation routes to the nearest open shelter and hospital on an interactive Leaflet/OpenStreetMap canvas.

## Multi-Agent Pipeline Architecture

```mermaid
flowchart LR
  U[Satellite / UAV / Field Uploads] --> A1[1. Data Ingestion Agent]
  A1 --> A2[2. Damage Assessment Agent]
  A2 -->|Server Proxy| G[Gemini 4 Hydrogen API]
  A2 -->|On API Failure| F[Rule-Based Hydrological Fallback]
  A2 --> A3[3. Georeferencing Agent]
  A3 -->|Mean Error <= 10 m Check| A4[4. Prioritization Agent]
  A4 --> A5[5. Dispatch / Response Agent]
  A5 --> UI[Dashboard + Leaflet Map + CSV/JSON Report]
```

## Multi-Agent Responsibilities

| Agent                         | Module                                | Responsibility                                                                                                                                                  |
| ----------------------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Data Ingestion Agent**      | `src/agents/dataIngestionAgent.ts`    | Loads Chennai satellite/UAV/ward telemetry and merges validated user uploads.                                                                                   |
| **Damage Assessment Agent**   | `src/agents/damageAssessmentAgent.ts` | Classifies flood severity (`None` / `Minor` / `Major` / `Destroyed`) and confidence via `/api/assess-damage` (Gemini) with TTL caching and rule-based fallback. |
| **Georeferencing Agent**      | `src/agents/georeferencingAgent.ts`   | Converts image pixel centroids to WGS84 coordinates via Ground Control Points and checks mean Haversine error against `<= 10 m`.                                |
| **Prioritization Agent**      | `src/agents/prioritizationAgent.ts`   | Scores and ranks zones using severity weight (55%), population density (25%), and vulnerable facility exposure (20%).                                           |
| **Dispatch / Response Agent** | `src/agents/dispatchResponseAgent.ts` | Allocates boats, NDRF teams, and medical units within regional inventory and generates evacuation corridors to nearest shelters and hospitals.                  |

## Features

- **Five-Agent Orchestrated Workflow**: Live workflow progress cards showing status, duration, and summaries per agent.
- **Georeferencing Accuracy Metric**: Prominent dashboard KPI displaying mean positional error in metres against the `<= 10 m` target.
- **Live Agent Reasoning & Handoff Log**: `aria-live` stream recording inter-agent handoffs, fallback activations, and verification notices.
- **Interactive Leaflet / OpenStreetMap View**: Colour-coded and label-annotated flood zones, shelters, hospitals, and dashed evacuation corridors, paired with an accessible text/table alternative.
- **Prioritized Zone Queue & Resource Dispatch**: Searchable, severity-filterable, paginated priority table and dispatch allocation cards.
- **UAV / Field Report Ingestion Form**: Client- and server-validated form supporting optional PNG/JPEG/WebP imagery (`<= 4 MB`).
- **Exportable Situation Reports**: One-click CSV (formula-safe) and JSON downloads.
- **How It Works Section**: Built-in dashboard guide tracing each agent to the problem statement.

## Tech Stack

- **Frontend**: React 19, TypeScript (strict, zero `any`), Tailwind CSS v4, Leaflet, Lucide React
- **Backend Proxy**: Node.js 22, Express 5, `@google/genai` (`gemini-4-hydrogen`)
- **Quality & Testing**: Vitest, React Testing Library, `@vitest/coverage-v8`, ESLint (`typescript-eslint`, `eslint-plugin-jsx-a11y`, `eslint-plugin-react-hooks`), Prettier
- **CI/CD**: GitHub Actions (`.github/workflows/ci.yml`)

## Folder Structure

```text
├── .github/workflows/ci.yml
├── server.ts
├── src/
│   ├── agents/
│   │   ├── damageAssessmentAgent.ts
│   │   ├── dataIngestionAgent.ts
│   │   ├── dispatchResponseAgent.ts
│   │   ├── georeferencingAgent.ts
│   │   ├── pipelineOrchestrator.ts
│   │   └── prioritizationAgent.ts
│   ├── components/
│   │   ├── AccessibilityBar.tsx
│   │   ├── ActivityLogPanel.tsx
│   │   ├── AgentWorkflowStatus.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── FloodMap.tsx
│   │   ├── HowItWorksSection.tsx
│   │   ├── MetricCard.tsx
│   │   ├── PriorityZonesTable.tsx
│   │   ├── ReportUploadForm.tsx
│   │   ├── ResourceDispatchPanel.tsx
│   │   └── SituationReportExport.tsx
│   ├── config/constants.ts
│   ├── services/
│   │   ├── apiClient.ts
│   │   └── cacheService.ts
│   ├── tests/
│   │   ├── agents/
│   │   ├── components/
│   │   └── utils/
│   ├── types/index.ts
│   └── utils/
│       ├── errors.ts
│       ├── formatters.ts
│       ├── geo.ts
│       └── sanitization.ts
```

## Setup and Run Instructions

1. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Add `GEMINI_API_KEY` inside `.env` (server-side only). If omitted, the Damage Assessment Agent transparently activates its deterministic rule-based fallback.
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Run in development (port 3000)**:
   ```bash
   npm run dev
   ```
4. **Build and run in production**:
   ```bash
   npm run build
   npm start
   ```

### Available npm Scripts

- `npm run dev` — Starts Express proxy + Vite dev middleware on `0.0.0.0:3000`
- `npm start` — Starts production Express server serving `dist/`
- `npm run build` — Builds code-split production client bundle
- `npm run lint` — Runs `tsc --noEmit` and ESLint (`strict` + `jsx-a11y`)
- `npm run format:check` — Verifies Prettier formatting
- `npm test` — Executes Vitest suite
- `npm run coverage` — Runs Vitest with V8 coverage thresholds (`>= 80%` lines/functions/statements)

## Testing & Coverage

Unit and component tests cover all five agents, geospatial math, sanitization, API error fallbacks, dashboard interactions, Leaflet map accessible table toggle, and form/file validation (`src/tests/`), with the Gemini proxy mocked in tests. Run:

```bash
npm run coverage
```

## Security Measures

See [SECURITY.md](./SECURITY.md) for the full threat model. Key safeguards:

- `GEMINI_API_KEY` stays strictly server-side in `server.ts`.
- Strict MIME (`image/png`, `image/jpeg`, `image/webp`) and `4 MB` size validation on uploads.
- XSS escaping (`escapeHtml`) and CSV formula neutralization (`sanitizeCsvCell`).
- Sliding-window rate limiting (`30 req/min/IP`), `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
- Pinned dependency versions in `package.json`.

## Accessibility Measures (WCAG 2.1 AA Checklist)

- [x] Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`) and strict `h1`–`h3` hierarchy
- [x] `Skip to main content` link and visible `focus-visible` outlines across all interactive controls
- [x] `aria-live="polite"` region for the Agent Reasoning & Handoff Log and `role="alert"` for errors
- [x] Non-color-only severity encoding (icon + text label + bordered contrast on every `SeverityBadge`)
- [x] High-contrast mode toggle (`High Contrast`) and `prefers-reduced-motion` CSS compliance
- [x] Accessible text/table alternative (`Show Accessible Map Table`) synced to the Leaflet map
- [x] Explicit `<label htmlFor>` associations and `aria-describedby` error wiring on all form inputs

## Efficiency Optimizations

- **Code Splitting & Lazy Loading**: `FloodMap` (Leaflet) and `HowItWorksSection` are loaded via `React.lazy` + `Suspense`, and `vite.config.ts` splits `react-vendor`, `leaflet-vendor`, and `icons-vendor` chunks.
- **Memoization & Debouncing**: `React.memo`, `useMemo`, and `useCallback` prevent redundant re-renders; search queries are debounced (`180 ms`).
- **API Caching**: `MemoryCache` caches Gemini assessment results with a 5-minute TTL so identical telemetry inputs do not re-trigger API requests.
- **Pagination**: Both the priority table and activity log paginate to 5 items per page.

## Alignment with the 6 Evaluation Criteria

| Criterion             | Implementation Highlights                                                                                                                                                                            |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Code Quality**      | Modular `agents/`, `components/`, `services/`, `utils/`, `types/`, `config/` layout; strict TS (zero `any`); TSDoc comments; typed `FloodOpsError` hierarchy + `ErrorBoundary`; ESLint + Prettier.   |
| **Security**          | Server-side Gemini proxy (`server.ts`); `.env.example` + `.gitignore`; MIME/size upload checks; XSS & CSV injection sanitization; CSP + security headers; rate limiter; pinned deps; `SECURITY.md`.  |
| **Efficiency**        | `React.lazy` + `Suspense`; Vite `manualChunks`; `React.memo`/`useMemo`/`useCallback`; debounced search; TTL assessment cache; paginated lists; `loading="lazy"` image previews.                      |
| **Testing**           | Vitest + React Testing Library covering all 5 agents, utils, dashboard, map, and upload form (including API failure & invalid input edge cases) with `>=80%` coverage and GitHub Actions CI.         |
| **Accessibility**     | WCAG 2.1 AA landmarks, skip link, `aria-live` logs, accessible map table alternative, icon+text severity indicators, keyboard focus rings, `prefers-reduced-motion`, high-contrast toggle.           |
| **Problem Alignment** | Explicit 5-agent Chennai flood pipeline, prominent `<= 10 m` georeferencing mean error KPI, Leaflet map with shelters/hospitals/routes, live reasoning log, CSV/JSON export, and How It Works guide. |

## Assumptions & Limitations

- Sample ward telemetry and Ground Control Points represent realistic Chennai monsoon scenarios; live municipal SCADA/ISRO feeds can be plugged into `DataIngestionAgent`.
- Dispatch routes compute straight-line corridors with midpoint waypoints; road-network graph routing (e.g., OSRM/Valhalla) is left for production integration.

## Future Scope

- Integrate live IMD Doppler radar and CMWSSB reservoir API webhooks.
- Add road-network flood-obstruction routing via OpenRouteService / Valhalla.
- Persist multi-day incident timelines in PostgreSQL / PostGIS.

## Screenshots

- _Dashboard Overview & Georeferencing KPI_: `[Add screenshot after running npm run dev]`
- _Interactive Leaflet Flood Map & Accessible Table_: `[Add screenshot after running npm run dev]`

## License

MIT
