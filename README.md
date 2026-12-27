# CodeSync

A real-time collaborative code editor built step by step.

## Project Structure

- `client/` — React frontend powered by Vite + Monaco Editor
- `server/` — Node.js + Express backend REST API (in-memory store for now)

## Prerequisites

- **Node.js** (v18 or newer, LTS recommended) and **npm**
- **Git**

## Setup & Running Locally

### 1. Start the Backend (`server`)

```bash
cd server
npm install
npm run dev
```

The server runs on `http://localhost:5001`.

### 2. Start the Frontend (`client`)

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173`.

---

## REST API Documentation

Base URL: `http://localhost:5001`

All responses follow a consistent JSON envelope:
- **Success:** `{ "success": true, "data": ... }`
- **Error:** `{ "success": false, "error": { "message": "...", "statusCode": 400 } }`

### Endpoints

| Method | Path | Description | Success Code |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Check server health | `200` |
| `POST` | `/api/workspaces` | Create a new workspace | `201` |
| `GET` | `/api/workspaces/:workspaceId` | Fetch a workspace and its files | `200` |
| `POST` | `/api/workspaces/:workspaceId/files` | Create a file inside a workspace | `201` |
| `PATCH` | `/api/workspaces/:workspaceId/files/:fileId` | Update a file's name, language, or content | `200` |
| `DELETE` | `/api/workspaces/:workspaceId/files/:fileId` | Delete a file from a workspace | `200` |

### `curl` Examples

```bash
# 1. Health check
curl -i http://localhost:5001/health

# 2. Create a workspace
curl -i -X POST http://localhost:5001/api/workspaces \
  -H "Content-Type: application/json" \
  -d '{"name":"Demo Workspace"}'

# 3. Get a workspace by ID
curl -i http://localhost:5001/api/workspaces/<WORKSPACE_ID>

# 4. Create a file inside a workspace
curl -i -X POST http://localhost:5001/api/workspaces/<WORKSPACE_ID>/files \
  -H "Content-Type: application/json" \
  -d '{"name":"app.py","content":"print(\"hello\")"}'

# 5. Update a file (partial update)
curl -i -X PATCH http://localhost:5001/api/workspaces/<WORKSPACE_ID>/files/<FILE_ID> \
  -H "Content-Type: application/json" \
  -d '{"content":"print(\"updated\")"}'

# 6. Delete a file
curl -i -X DELETE http://localhost:5001/api/workspaces/<WORKSPACE_ID>/files/<FILE_ID>
```

---

## Automated Tests

Tests use **Vitest** (client & server) and **Supertest** (backend REST API with an isolated in-memory Prisma test double so the dev/production database is never modified).

### Run Client Tests
```bash
cd client
npm test
```

### Run Server Tests
```bash
cd server
npm test
```

---

## Security & Production Readiness Review

> [!WARNING]
> **CodeSync is currently a local development prototype and is NOT ready for public internet deployment** until the items below are addressed:

1. **Login:** Users log in with GitHub or continue as a guest with only a name. Google login is supported by the server but has no button yet. Every workspace route and WebSocket connection checks the login session.
2. **Workspace Access:** A logged-in user also needs the workspace key from its share link. There are no per-user roles yet, so anyone logged in with the link can edit.
3. **WebSocket Connection Abuse:** `yjsServer.js` and `wsServer.js` enforce per-frame `maxPayload` caps (`1 MB` / `64 KB`), but lack connection rate-limiting, per-IP socket limits, and idle timeouts.
4. **Database Access Boundaries:** Prisma runs strictly on the server (never in React), and `PATCH` rejects REST `content` overwrites, but production needs per-user row-level authorization before DB queries execute.
5. **Production Secret Management:** `.env` is gitignored locally; production deployments must inject `DATABASE_URL` and `CLIENT_URL` via a secure secret manager (never committed to Git).

---

## Production Deployment Guide (Free-Tier Compatible)

CodeSync uses a **3-part deployment**:
1. **PostgreSQL** on **Neon** (free persistent Postgres with TLS)
2. **Backend (`server/`)** on **Render Web Service** (persistent Node.js + `WSS` WebSockets)
3. **Frontend (`client/`)** on **Vercel** (static Vite SPA over `HTTPS`)

### Step 1: Database (Neon)
1. Create a free PostgreSQL project on [neon.tech](https://neon.tech) and copy the connection string (`?sslmode=require`).
2. Never use `prisma migrate dev` in production — the backend build runs `npm run prisma:deploy` (`prisma migrate deploy`) automatically.

### Step 2: Backend (Render)
1. Connect your GitHub repo to [render.com](https://render.com) using the root `render.yaml` (or create a Web Service with `Root Directory: server`, `Build Command: npm install && npm run build && npm run prisma:deploy`, `Start Command: npm start`, `Health Check Path: /health`).
2. Set `DATABASE_URL` (from Neon) and `CLIENT_URL` (your Vercel URL, e.g. `https://codesync.vercel.app`) in Render's Environment Variables, plus `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. The GitHub callback URL is `<CLIENT_URL>/api/auth/github/callback`.
3. Verify `https://<your-render-url>/health` returns HTTP `200`.

### Step 3: Frontend (Vercel)
1. Import the repo in [vercel.com](https://vercel.com) with `Root Directory: client`, `Build Command: npm run build`, `Output Directory: dist`.
2. Set these **build-time** Environment Variables in Vercel (must use `wss://`):
   - `VITE_WS_URL=wss://<your-render-url>/ws`
   - `VITE_YJS_WS_URL=wss://<your-render-url>/yjs`
3. Set your Render URL in `client/vercel.json`, which forwards `/api` to the backend.
4. Deploy and test creating a workspace, copying the share link (`?workspace=...#key=...`), and editing across two browsers.

### Rollback Considerations
- **Frontend:** In Vercel, click **Rollback** on any previous deployment (instant CDN switch).
- **Backend:** In Render, redeploy the previous working commit.
- **Database:** Prisma `migrate deploy` is forward-only — always test migrations locally first and back up Neon before destructive schema changes.
