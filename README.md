# CodeSync

[![Tests](https://github.com/vanshmalik303/codesync/actions/workflows/tests.yml/badge.svg)](https://github.com/vanshmalik303/codesync/actions/workflows/tests.yml)

**Write and run code together in the browser.** Share one link, open the same file, and see each other type live.

**[Try it live](https://codesync-sigma-five.vercel.app)**: continue as a guest with just a name, no account needed.

> The server runs on a free plan and sleeps when nobody uses it. The first visit can take up to a minute.

![Demo: two people type in the same file, run it, add a file and preview a web page](docs/demo.gif)

## Features

- **Live editing:** several people can type in the same file, with named cursors.
- **No lost edits:** if two people type at once, their changes are merged.
- **Run JavaScript and Python:** press Run and the output opens under the editor. Nothing to install.
- **Preview web pages:** see an HTML file with its CSS and JavaScript working.
- **Shared file list:** new, renamed and deleted files appear for everyone.
- **Folders:** name a file `src/app.js` and it goes in a `src` folder.
- **Import a folder:** bring in a project from your computer. Secret files such as `.env` are skipped.
- **Download as ZIP:** take the finished project home.
- **GitHub login or guest access**
- **Light and dark themes**

![Two people editing the same file in CodeSync](docs/screenshot.png)

## Built with

| Part | Tools |
| :--- | :--- |
| Frontend | React, Vite, Monaco Editor (the editor inside VS Code) |
| Live editing | Yjs, WebSockets |
| Running code | Web Workers, sandboxed iframes, Pyodide (Python for browsers) |
| Backend | Node.js, Express |
| Database | PostgreSQL, Prisma |
| Tests | Vitest, Supertest |
| Hosting | Vercel (frontend), Render (backend), Neon (database) |

## How it works

```mermaid
flowchart LR
    A[Browser A] <-->|live edits| S[Node.js server]
    B[Browser B] <-->|live edits| S
    S <-->|saves code| D[(PostgreSQL)]
```

1. Each browser keeps its own copy of the open file, so typing feels instant.
2. Every change goes to the server over a WebSocket, a connection that stays open both ways.
3. The server passes the change to everyone else in that file.
4. About one second after people stop typing, the server saves the file to PostgreSQL.

**Why Yjs?** It is a CRDT, a data structure that merges changes in any order and still gives everyone the same result. Nobody has to lock a file or fix conflicts by hand.

The server uses two WebSocket paths:

- `/yjs` carries the edits and cursors for one file.
- `/ws` tells people when the list of files changes.

## How running code works

Code runs in the browser of the person who presses Run, never on the server.

1. The code goes into a **sandboxed iframe**. The browser treats it as a different website, so it cannot read the login or the workspace.
2. JavaScript and Python then run in a **Web Worker**, a separate thread. An endless loop cannot freeze the editor, and Stop ends it.
3. Python uses Pyodide, which is only downloaded the first time someone runs a Python file.

**Limits:**

- Run uses one file at a time, without npm or pip packages.
- Python's `input()` does not work.
- `localStorage` and `alert()` do not work in the HTML preview.

## Problems solved along the way

- **Files sometimes opened blank.** The browser asked for the file while the server was still checking the access key, so the request was lost. The server now pauses the connection until the check is done.
- **Switching files disconnected people.** The new file tried to use the old file's closed editor. Each file now gets its own editor and connection.
- **Creating a file took about 4 seconds.** Every action asked the database the same questions again. Remembering logins and workspace keys cut it to about 0.7 seconds.
- **The page downloaded the code editor twice.** Sharing one copy cut the main script from 832 KB to about 92 KB.

## Security

- Code that people run is sealed off from the login and the workspace.
- Login cookies cannot be read by scripts, and only a hash of each session is stored.
- Both the API and the WebSockets check the login **and** the workspace key.
- The workspace key sits after the `#` in the share link, a part browsers do not send when they load a page.

**Known limits:**

- Anyone who has the share link can edit. There are no view-only links yet, and a link cannot be cancelled.
- Guest names are not verified.
- There is no rate limiting yet.
- Live rooms are kept in memory, so the app runs on one server.

## Run it on your computer

You need **Node.js 22.12 or newer** and a **PostgreSQL** database.

**1. Start the server**

```bash
cd server
npm install
cp .env.example .env
```

Put your database address in `server/.env`, then run:

```bash
npm run build
npm run prisma:deploy
npm run dev
```

**2. Start the client** in a second terminal

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173 and continue as a guest.

**GitHub login (optional):** create an OAuth app in GitHub under Settings → Developer settings. Use the callback URL `http://localhost:5173/api/auth/github/callback`, then add `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` to `server/.env`.

## Run the tests

```bash
cd server && npm test
cd client && npm test
```

The server tests use a stand-in for the database, so they never touch real data. GitHub also runs all the tests on every push.

## Project structure

```
client/src/
  api/          Calls to the server
  components/   Everything you see on screen
  hooks/        The app's logic: workspaces, files, tabs, shortcuts, running code
  runner/       The sealed page where people's code runs
  utils/        Small helpers: folder tree, import, ZIP download, HTML preview
server/
  prisma/       Database tables and migrations
  src/
    routes/       Which URL runs which function
    controllers/  Reads the request and sends the answer
    services/     The rules, and the database calls
    websocket/    Live editing and file list updates
  tests/
```

## API

Every route except the health check and the login routes needs a login. Routes with a workspace ID also need the workspace key in the `x-workspace-key` header.

| Method | Path | What it does |
| :--- | :--- | :--- |
| `GET` | `/health` | Check that the server is running |
| `GET` | `/api/auth/github/login` | Log in with GitHub |
| `POST` | `/api/auth/guest` | Continue as a guest |
| `GET` | `/api/auth/me` | Who is logged in |
| `POST` | `/api/auth/logout` | Log out |
| `POST` | `/api/workspaces` | Create a workspace |
| `GET` | `/api/workspaces/:workspaceId` | Get a workspace and its list of files |
| `GET` | `/api/workspaces/:workspaceId/files` | Get every file with its code |
| `POST` | `/api/workspaces/:workspaceId/files` | Create a file |
| `POST` | `/api/workspaces/:workspaceId/files/import` | Import many files |
| `PATCH` | `/api/workspaces/:workspaceId/files/:fileId` | Rename a file or change its language |
| `DELETE` | `/api/workspaces/:workspaceId/files/:fileId` | Delete a file |

## Deploy your own

**Database (Neon):** create a project and copy its connection string.

**Server (Render):** create a Web Service with these settings.

| Setting | Value |
| :--- | :--- |
| Root directory | `server` |
| Build command | `npm install && npm run build && npm run prisma:deploy` |
| Start command | `npm start` |
| `DATABASE_URL` | Your Neon connection string |
| `CLIENT_URL` | Your Vercel address, with no `/` at the end |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | From your GitHub OAuth app |

Do not set `NODE_ENV=production`: the build would skip `prisma` and fail.

**Client (Vercel):** use `client` as the root directory and set these variables.

| Variable | Value |
| :--- | :--- |
| `VITE_WS_URL` | `wss://<your-render-address>/ws` |
| `VITE_YJS_WS_URL` | `wss://<your-render-address>/yjs` |

Then put your Render address in `client/vercel.json`, which forwards `/api` to the server. In your GitHub OAuth app, set the callback URL to `<your-vercel-address>/api/auth/github/callback`.

## What's next

- Accounts that remember your workspaces
- View-only links
- Moving the server and database closer to users
