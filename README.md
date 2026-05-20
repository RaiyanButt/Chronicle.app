# Event-Sourced Workspace

A project management tool (Kanban + Docs) built on event sourcing — every action is an immutable event, giving you time-travel and a full audit log for free.

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 14 + TypeScript |
| Styling | Tailwind + shadcn/ui |
| Backend | Node.js + Express + TypeScript |
| Database | PostgreSQL (events, snapshots) |
| Cache / Pub-Sub | Redis |
| Real-time | Socket.io |
| Auth | JWT + refresh tokens |

## Project Structure

```
event-sourced-workspace/
├── apps/
│   ├── web/          # Next.js frontend
│   └── api/          # Express backend
├── packages/
│   └── shared/       # Shared TypeScript types
├── db/
│   └── migrations/   # SQL schema files
└── infra/
    └── docker-compose.yml
```

## Getting Started

### 1. Start infrastructure (Postgres + Redis)

```bash
cd infra
docker compose up -d
```

### 2. Start the API

```bash
cd apps/api
cp .env.example .env   # fill in your values
npm run dev
```

### 3. Start the frontend

```bash
cd apps/web
npm run dev
```

Frontend → http://localhost:3000  
API → http://localhost:4000

## Key Concepts

**Event Store** (`apps/api/src/services/eventStore.ts`) — core append/replay logic.

**Time travel** — query events with `loadEventsAt(streamId, date)` to reconstruct any past state.

**Snapshots** — periodic saves of computed state so you don't replay thousands of events on every load.

**Optimistic UI** — frontend updates instantly, rolls back if the server rejects.
