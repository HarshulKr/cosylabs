# Deployment Instructions: CocktailFlavourDB (cdb3)

This repository contains the hardened, production-ready version of the CocktailFlavourDB application. It is structured as a unified monorepo containing a React + Vite frontend (`client`) and an Express.js Backend-for-Frontend (BFF) proxy (`server`).

In production, the Express backend serves both the `/api` routes and the compiled static frontend assets.

---

## ⚙️ Required Environment Variables

Ensure these environment variables are configured in the production deployment dashboard:

| Variable                  | Description                                                                                                                        | Example / Recommended Value                                        |
| :------------------------ | :--------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------- |
| `NODE_ENV`                | Sets execution environment. Enforces secure error handling, CORS limits, and static asset serving.                                 | `production`                                                       |
| `PORT`                    | The port the Express application listens on.                                                                                       | `8080` (or set automatically by host)                              |
| `COCKTAILDB_API_BASE_URL` | **[CRITICAL]** The URL of the upstream CocktailDB database server. The server will fail to start if this is missing in production. | `http://192.168.1.92:7777/cocktaildb` (or production API endpoint) |
| `ALLOWED_ORIGINS`         | Comma-separated whitelist of frontend domains allowed to query the BFF (CORS restriction).                                         | `https://cosylab.iiitd.edu.in/`                                    |

---

## 🚀 Build and Deployment Workflow

Follow these steps to deploy the application:

### 1. Install Dependencies

Run `npm install` at the project root. This triggers a `postinstall` script to automatically download all packages for the server and client folders:

```bash
npm install
```

### 2. Build Frontend Assets

Compile the React frontend client. This outputs static assets to `client/dist/`, which the Express server serves in production mode:

```bash
npm run build
```

### 3. Start the Server

Boot the Express backend in production mode.

```bash
npm start
```

---

## 🔒 Implemented Security & Performance Adjustments

This code has been audited and hardened with the following defenses:

- **Rate Limiting:** Backend endpoints are throttled to `300 requests per 15 minutes` per client IP to prevent brute-force attacks and upstream overloading.
- **Helmet:** Standard HTTP security headers are mounted (CSP disabled to avoid asset resource blocking).
- **GZIP Compression:** Response JSON payloads are compressed for high performance.
- **Input Validation:** The `:imageId` endpoint parameter is strictly sanitized with an alphanumeric/regex filter to prevent directory traversal attempts.
- **Redacted Errors:** Internal database error stack traces are redacted for 5xx responses in production to prevent upstream endpoint leakages.
- **LRU Cache Limit:** The server in-memory caching is capped at a maximum of `500 entries` to prevent memory exhaustion.
- # **Optimized Assets:** Large background images are pre-compressed to WebP format, reducing asset payloads by over **96%**.

# CocktailDB3_Frontend_2026

> > > > > > > 59d5436ef9d847a74472102bebf46778718ed0e4
