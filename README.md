# GridResQ

GridResQ is a citizen-centric power outage management platform. Citizens will be able to report and track outages, and electricity authorities will be able to review complaints and manage disruptions. The research proposal, *GridResQ: A Citizen-Centric Power Outage Reporting and Incident-Clustering Framework Using DBSCAN and Confidence Scoring*, describes grouping reports by location and time to help staff identify likely incidents. Confidence scores support staff review, and the utility confirms incidents.

This repository contains the development scaffold, a starter web page, and an API health endpoint.

## Stack

- Web client uses React, JavaScript, and Vite.
- REST API uses Node.js, Express, and CORS middleware.
- Use Node.js 22.12+ on the 22.x release line or Node.js 24+, with npm.

## Structure

```text
GridResQ/
├── frontend/
│   └── src/
│       ├── app/       # Root React component
│       └── main.jsx   # Web entry point
├── backend/
│   ├── .env.example
│   └── src/
│       ├── config/    # Environment configuration
│       ├── routes/    # REST endpoints
│       ├── app.js     # Express application
│       └── server.js  # HTTP server entry point
├── AGENTS.md
├── CHANGELOG.md
├── README.md
└── .gitignore
```

## Local development

Run the frontend in one terminal from the repository root.

```sh
cd frontend
npm ci
npm run dev
```

Open [the frontend](http://localhost:5173). To build the frontend, run `npm run build` from the frontend directory.

Run the backend in another terminal from the repository root.

```sh
cd backend
npm ci
npm run dev
```

Open [the API health endpoint](http://localhost:3000/api/health) to check for `{"status":"ok"}`. Use `npm start` to run the API without watch mode.

To customize the backend, copy `backend/.env.example` to `backend/.env` and edit `PORT` or the comma-separated `CORS_ORIGINS`. The built-in defaults match the example. The API exposes JSON over HTTP independently of the web client, so a future React Native client can call the same endpoints.

## Standalone outage map

The map appears on the [GridResQ homepage](http://localhost:5173/#home) and is also available as a [standalone page](http://localhost:5173/map.html). Both run with the frontend alone. Pinch or double-click to zoom, or focus the map and use the mouse wheel or the + and − keys. Drag to pan, and choose a neighbourhood or click the map to select a location. Switch between individual outage points and the heatmap to compare report concentration.

The reusable `OutageMap` component takes an `outages` array with `id`, `name`, `latitude`, `longitude`, and `reports` fields. The demo passes fictional Coimbatore reports from `frontend/src/map/mockOutages.js`. Report counts weight the heatmap. The basemap uses [OpenStreetMap tiles](https://operations.osmfoundation.org/policies/tiles/) and needs an internet connection.

## Frontend demo workflows

Navigation includes citizen reporting, incident tracking, My reports, grid notices, followed updates, a utility review preview, and information about the demo. Changes persist in browser local storage. The utility preview supports status updates, review notes, report splitting, incident merging, and urgent-need review.

Data, confidence scores, notices, and utility actions are illustrative. New reports await analysis. Authentication, automatic DBSCAN clustering, external notifications, and attachment uploads require future service integration. Attachment filenames alone are retained locally.

## Automatic TNPDCL schedule collection

The backend starts a collector on startup, checks again every six hours after success, and retries failed attempts with a 15-minute backoff increasing to six hours. Keep the backend running for scheduled collection. Successful snapshots are atomically saved in the ignored backend/data directory and restored after restart. The read-only GET /api/shutdowns endpoint returns source records, collection timestamps, stale status, and collection errors.

Copy backend/.env.example to backend/.env and configure GEMINI_API_KEY and GEMINI_MODEL with an image-capable model supporting generateContent in your Gemini account. Credentials stay on the backend. The collector sends the portal verification image to Google's Gemini API, which can incur provider charges. Start the backend and frontend in separate terminals. Vite proxies /api to localhost port 3000. For deployment, route /api to the backend using your hosting proxy.

The collector requests the public JSF page, preserves session cookies and hidden form state, selects All circles, reads the verification image, and submits the form. It validates recognizable shutdown table headers before replacing the cached snapshot. A verification failure or unexpected page preserves previous data. Homepage and Grid News panels poll the API once per minute and filter to Coimbatore circles.

Live end-to-end collection remains unverified until image-reader credentials are configured. The form was inspected from the live portal, while shutdown table parsing and submission were tested with synthetic fixtures. The results table may need adaptation after the first successful live submission. Schedule changes replace the snapshot, and missing records are not inferred to be explicit cancellations. Geographic boundaries are not inferred from affected-area text.
