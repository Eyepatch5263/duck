<div align="center">

# Duck

![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=flat&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?style=flat&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat&logo=typescript&logoColor=white)
![Monaco Editor](https://img.shields.io/badge/Editor-Monaco-007ACC?style=flat&logo=visualstudiocode&logoColor=white)
![Auth](https://img.shields.io/badge/Auth-Clerk-6C47FF?style=flat&logo=clerk&logoColor=white)
![Database](https://img.shields.io/badge/PostgreSQL-Drizzle%20ORM-4169E1?style=flat&logo=postgresql&logoColor=white)
![Cloudflare D1](https://img.shields.io/badge/Cloudflare%20D1-SQLite-F38020?style=flat&logo=cloudflare&logoColor=white)
![LSP](https://img.shields.io/badge/LSP-WebSocket%20JSON--RPC-010101?style=flat&logo=socketdotio&logoColor=white)
![Docker](https://img.shields.io/badge/Runners-Docker-2496ED?style=flat&logo=docker&logoColor=white)
![Vercel](https://img.shields.io/badge/Web-Vercel-000000?style=flat&logo=vercel&logoColor=white)
![Java](https://img.shields.io/badge/Java-21-ED8B00?style=flat&logo=openjdk&logoColor=white)
![C++](https://img.shields.io/badge/C%2B%2B-20-00599C?style=flat&logo=cplusplus&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat&logo=python&logoColor=white)
![Go](https://img.shields.io/badge/Go-1.23-00ADD8?style=flat&logo=go&logoColor=white)

</div>

Duck is a low-level design and machine-coding practice platform featuring **33 system-design problems**, multi-package starter codebases across **5 languages** (`Java`, `C++`, `TypeScript`, `Python`, `Go`), zoomable UML class diagrams, live LSP diagnostics, and a **6-layer deterministic evaluation engine** (zero AI involvement).

## Features

- **33 Real-World LLD Problems**: Structured system-design prompts (Parking Lot, Vending Machine, Elevator System, Splitwise, LRU Cache, Stack Overflow, and more) with functional requirements and entity breakdowns.
- **Multi-Package Browser IDE**: Monaco editor with custom themes, recursive collapsible package/folder explorer, multi-file editing, and starter ZIP downloads across **Java, C++, TypeScript, Python, and Go**.
- **Zoomable UML Class Diagrams**: Lossless WebP UML diagrams for every problem with modal expand, `+`/`-` controls, keyboard shortcuts, and scroll zoom.
- **Live Language-Server Diagnostics**: Real-time LSP feedback via `jdtls`, `clangd`, `typescript-language-server`, `pyright`, and `gopls` over WebSocket JSON-RPC.
- **6-Layer Deterministic Engine**: Evaluates submissions across **Functional**, **Property-Based**, **Concurrency**, **Complexity & Scale**, **Architecture**, and **Static Analysis (SARIF v2.1.0)** into a reproducible `0–100` (`A–F`) report — zero AI variance.
- **Clerk Auth & Submission History**: Per-user drafts, run logs, full evaluation breakdowns, and multi-file code snapshots stored in PostgreSQL, Cloudflare D1, or local SQLite.

## Architecture (Vercel + Cloud Docker)

- **Web App (`web/`)**: Next.js App Router deployed to **Vercel** (Root Directory: `machine-coding/web`). Uses **Clerk** (`@clerk/nextjs`) for authentication and **PostgreSQL / Cloudflare D1** (with local `duck.sqlite` fallback) for drafts, runs, and submissions.
- **Isolated Language Runners (`docker-compose.yml`)**: Five no-network, read-only Docker containers (`runner-java`, `runner-cpp`, `runner-typescript`, `runner-python`, `runner-go`) executing functional, property-based, concurrency, complexity, architecture, and SARIF static checks aggregated into a `0–100` (`A–F`) deterministic report.
- **Standalone WebSocket LSP (`lsp/`)**: A 6th Docker container running `jdtls`, `clangd`, `typescript-language-server`, `pyright`, and `gopls` for live editor diagnostics over `wss://`.

## Local Development

From `machine-coding/web`:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. Note that `npm run dev` runs `tsx server.ts --dev` so WebSocket LSP upgrades work locally on the same port.

### Verification Commands

```bash
npm test          # Node test suite (tests/*.test.ts)
npm run check     # TypeScript typecheck (tsc --noEmit)
npm run build     # Production Next.js build
```

## Cloud Docker Stack (Runners + LSP)

From `machine-coding/`:

```bash
RUNNER_TOKEN=your-runner-secret LSP_TOKEN=your-lsp-secret APP_ORIGIN=https://your-app.vercel.app docker compose up --build -d
```

Services bind to `127.0.0.1` for an HTTPS/WSS reverse proxy (Caddy, Nginx, or Cloudflare Tunnel):
- `runner-java`: `127.0.0.1:4001 -> 4000`
- `runner-cpp`: `127.0.0.1:4002 -> 4000`
- `runner-typescript`: `127.0.0.1:4003 -> 4000`
- `runner-python`: `127.0.0.1:4004 -> 4000`
- `runner-go`: `127.0.0.1:4005 -> 4000`
- `lsp`: `127.0.0.1:4006 -> 4006`

## Vercel Environment Variables

Set these in your Vercel project (Root Directory: `machine-coding/web`):

- **Clerk**:
  - `CLERK_PUBLISHABLE_KEY`
  - `CLERK_SECRET_KEY`
- **App Origin**:
  - `BUILDROUND_MODE=live`
  - `APP_ORIGIN=https://your-app.vercel.app` (no trailing slash)
- **Database** (choose PostgreSQL or Cloudflare D1):
  - `DATABASE_URL` (PostgreSQL connection string)
  - or `BUILDROUND_DATABASE=d1`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_D1_DATABASE_ID`, `CLOUDFLARE_API_TOKEN`
- **Cloud Runners & LSP**:
  - `RUNNER_TOKEN`
  - `RUNNER_JAVA_URL`, `RUNNER_CPP_URL`, `RUNNER_TYPESCRIPT_URL`, `RUNNER_PYTHON_URL`, `RUNNER_GO_URL`
  - `LSP_URL`, `LSP_WS_URL` (optional; defaults to `LSP_URL` with `ws`/`wss`), `LSP_TOKEN`
