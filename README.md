# CodeSync

A real-time collaborative code editor built step by step.

## Project Structure

- `client/` — React frontend powered by Vite
- `server/` — Node.js + Express backend API

## Prerequisites

- **Node.js** (v18 or newer, LTS recommended) and **npm**
- **Git** (on macOS, install Xcode Command Line Tools via `xcode-select --install`)

## Setup & Running Locally

### 1. Start the Backend (`server`)

```bash
cd server
npm install
npm run dev
```

The server runs on `http://localhost:5001`.

Test the health endpoint:

```bash
curl http://localhost:5001/health
```

### 2. Start the Frontend (`client`)

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173`.
