# CocktailFlavorDB

A full-stack web application for exploring cocktails, their ingredients, and the flavor compounds behind them. Built at **CoSyLab (Complex Systems Laboratory), IIIT-Delhi**, under Prof. Ganesh Bagler.
https://cosylab.iiitd.edu.in/cocktailflavordb/

CocktailFlavorDB connects three layers of data — **cocktail recipes → ingredients → flavor molecules** — and lets users search, compare, and visualize how they relate. Users can find cocktails by name, ingredient, flavor compound or nutrition values, see which ingredients share flavor molecules, and browse an interactive network graph of the connections.

---

## Features

**Search and browse**
- **Cocktails:** search by title with autocomplete, paginated catalog, "Cocktail of the Day", highest-rated and most-voted lists, and a detail page for each cocktail with its recipe, ingredients and related cocktails.
- **Ingredients:** searchable, paginated catalog with ingredient profiles (category, linked cocktails, flavor compounds).
- **Flavor compounds:** instant type-to-search over flavor molecules, showing molecular weight, PubChem links and 2D structure images, plus a tabbed view of the cocktails and ingredients that contain each compound.
- **Nutrition search:** filter cocktails by nutritional ranges.

**Analysis and visualization**
- **Pairing Explorer:** pick two cocktails or two ingredients and compare them side by side, including the flavor compounds they share.
- **Flavor Network:** an interactive node graph (custom SVG, radial layout) linking a cocktail, ingredient or compound to everything connected to it, with a color legend for each node type.

**Usability**
- Responsive glassmorphic UI that works on mobile, with dark and light themes.
- Loading skeletons, empty states, error states and a React error boundary.
- About, FAQ and How-to-Use pages.

---

## Tech Stack

| Layer | Technologies |
| :-- | :-- |
| Frontend | React 19, Vite, React Router v7, Tailwind CSS, Lucide icons |
| Backend | Node.js, Express 4 (Backend-for-Frontend proxy), Axios |
| Security and performance | Helmet, express-rate-limit, compression (GZIP), CORS whitelist, in-memory LRU cache |
| Data sources | CoSyLab CocktailDB API (upstream), PubChem (compound structures), Wikipedia (ingredient images) |
| Tooling | npm workspaces-style monorepo, concurrently, nodemon, oxlint |

---

## Architecture

```
Browser (React + Vite SPA)
        │   /cocktailflavordb/api/...
        ▼
Express BFF server  ──►  CoSyLab CocktailDB API (upstream)
  • normalizes responses       ──►  PubChem (structure images)
  • caches GET responses
  • rate limits, Helmet, CORS
  • local JSON fallbacks
  • serves built frontend in production
```

The Express server acts as a **Backend-for-Frontend (BFF)**. It sits between the React app and the upstream lab database, so the frontend never calls the database directly. It reshapes upstream responses into one consistent `{ success, data, error }` format, caches them, and serves local fallback data (`server/src/data/*.json`) when the upstream server is unreachable or doesn't support an endpoint yet. At startup it reads the upstream API version to set feature flags.

In production, one Node process serves both the `/api` routes and the compiled React app. The app is deployed under the `/cocktailflavordb/` subpath, and a small helper (`publicAsset.js`) resolves static assets and API URLs correctly under it.

---

## Project Structure

```
cocktailflavordb/
├── package.json            # Root scripts: install, build, start, dev
├── .env.example            # Environment variable template
├── client/                 # React + Vite frontend
│   ├── public/             # Logos, backgrounds (WebP), placeholders
│   └── src/
│       ├── pages/          # Home, Cocktails, Ingredients, Flavors, detail pages,
│       │                   # PairingExplorer, FlavorNetwork, SearchResults, About, FAQs, HowToUse
│       ├── components/     # home/, layout/, network/, ui/ (cards, tabs, carousel, skeletons)
│       ├── hooks/          # useApi, useTheme, useSessionState
│       └── lib/            # apiClient, publicAsset
└── server/                 # Express BFF
    ├── server.js           # Entry point
    └── src/
        ├── app.js          # Middleware and route mounting
        ├── config/         # env.js, featureFlags.js
        ├── routes/         # cocktails, search, ingredients, flavors, network,
        │                   # nutrition, images, structure, meta
        ├── middleware/     # cache, normalizeResponse, errorHandler
        ├── services/       # cocktaildbClient (upstream API wrapper)
        └── data/           # Fallback JSON (flavors, ingredients, cocktail of the day)
```

---

## API Overview

All endpoints are served under `/api`.

| Area | Endpoints |
| :-- | :-- |
| Cocktails | `GET /cocktails/of-the-day`, `/top-rated`, `/by-votes`, `/catalog`, `/detail`, `/:id/related` |
| Search | `GET /cocktails/search/title`, `GET /cocktails/suggest`, `POST /cocktails/search/ingredients`, `GET /cocktails/search/flavor-compound` |
| Nutrition | `GET /cocktails/search/nutrition`, `POST /cocktails/search/nutrition-all`, `GET /meta/nutrition-ranges` |
| Ingredients | `GET /ingredients/search`, `/frequency`, `/detail`, `/:id` |
| Flavors | `GET /flavors/search`, `/:pubchemId`, `/:pubchemId/cocktails`, `/:pubchemId/ingredients` |
| Network | `GET /network/cocktail/:id`, `/network/ingredient/:name`, `/network/flavor/:nameOrId` |
| Media | `GET /images/:imageId`, `GET /structure/:pubchemId` (PubChem structure) |
| Meta | `GET /features`, `GET /meta/base-ingredients` |

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Access to the CocktailDB upstream API (the lab's database server)

### 1. Clone and install

```bash
git clone https://github.com/HarshulKr/cosylabs.git
cd cosylabs/cocktailflavordb
npm install        # also installs server/ and client/ dependencies
```

### 2. Configure environment

Copy `.env.example` to `.env` and fill in the values:

| Variable | Purpose |
| :-- | :-- |
| `PORT` | Port for the Express server (default `4000`) |
| `COCKTAILDB_API_BASE_URL` | URL of the upstream CocktailDB API (**required in production**) |
| `CACHE_TTL_SECONDS` | Cache lifetime for GET responses (default `300`) |
| `ALLOWED_ORIGINS` | Comma-separated CORS whitelist for production |
| `VITE_API_BASE_URL` | API URL used by the frontend in development |
| `NODE_ENV` | `development` or `production` |

### 3. Run in development

```bash
npm run dev
```
This starts the Express server on `http://localhost:4000` and the Vite dev server on `http://localhost:5173` (with `/api` proxied to the backend).

### 4. Build and run in production

```bash
npm run build      # builds the React app into client/dist
npm start          # starts Express in production mode, serving API + frontend
```

---

## Security and Performance

- **Rate limiting:** 300 requests per 15 minutes per IP.
- **Helmet** security headers and a **CORS whitelist** in production.
- **Input validation:** image IDs are checked against a strict pattern to block path traversal.
- **Redacted errors:** internal error details are hidden from 5xx responses in production.
- **Caching:** in-memory cache for GET responses, capped at 500 entries.
- **GZIP compression** of API responses.
- **Optimized assets:** large background images converted to WebP, cutting their size by over 96%.
- **Resilience:** JSON fallbacks keep the flavor and ingredient pages working when the upstream database is down.

---

## Contributors

- Harshul
- Manyata Mathur

Developed at CoSyLab, IIIT-Delhi.
