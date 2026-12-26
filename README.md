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

1. **Missing Authentication:** Users have temporary client-side display names in `sessionStorage` with no login, password, or JWT/session verification.
2. **Missing Workspace Authorization:** **Obscuring or using random UUID workspace IDs is NOT authorization.** Anyone who obtains a `workspaceId` can currently read/modify files via REST or join its `/yjs` WebSocket room. Production requires checking authenticated user membership/roles on every REST route and WebSocket `upgrade`.
3. **WebSocket Connection Abuse:** `yjsServer.js` and `wsServer.js` enforce per-frame `maxPayload` caps (`1 MB` / `64 KB`), but lack connection rate-limiting, per-IP socket limits, and idle timeouts.
4. **Database Access Boundaries:** Prisma runs strictly on the server (never in React), and `PATCH` rejects REST `content` overwrites, but production needs per-user row-level authorization before DB queries execute.
5. **Production Secret Management:** `.env` is gitignored locally; production deployments must inject `DATABASE_URL` and `CLIENT_URL` via a secure secret manager (never committed to Git).
