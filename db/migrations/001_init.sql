-- ============================================================
-- Migration 001: Core event-sourcing schema
-- ============================================================

-- Users
CREATE TABLE IF NOT EXISTS users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  avatar_url  TEXT,
  password_hash TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Workspaces
CREATE TABLE IF NOT EXISTS workspaces (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  slug        TEXT UNIQUE NOT NULL,
  owner_id    UUID REFERENCES users(id),
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Workspace membership
CREATE TABLE IF NOT EXISTS workspace_members (
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id      UUID REFERENCES users(id) ON DELETE CASCADE,
  role         TEXT NOT NULL DEFAULT 'member', -- owner | admin | member
  joined_at    TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (workspace_id, user_id)
);

-- ============================================================
-- THE HEART: immutable event log
-- ============================================================
CREATE TABLE IF NOT EXISTS events (
  id          BIGSERIAL PRIMARY KEY,
  stream_id   UUID NOT NULL,          -- which board or doc this belongs to
  type        TEXT NOT NULL,           -- "TaskCreated", "TaskMoved", etc.
  payload     JSONB NOT NULL,          -- the data for this event
  actor_id    UUID REFERENCES users(id),
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Fast lookups: all events for a stream, in order
CREATE INDEX IF NOT EXISTS idx_events_stream_time ON events (stream_id, created_at ASC);

-- Fast time-travel queries
CREATE INDEX IF NOT EXISTS idx_events_stream_before ON events (stream_id, created_at DESC);

-- ============================================================
-- Snapshots: avoid replaying 10,000 events every page load
-- ============================================================
CREATE TABLE IF NOT EXISTS snapshots (
  stream_id   UUID PRIMARY KEY,
  state       JSONB NOT NULL,          -- serialized board/doc state
  as_of       TIMESTAMPTZ NOT NULL,    -- timestamp of last event included
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- Boards and Docs (metadata only — state lives in events)
-- ============================================================
CREATE TABLE IF NOT EXISTS boards (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  created_by   UUID REFERENCES users(id),
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS docs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  title        TEXT NOT NULL DEFAULT 'Untitled',
  created_by   UUID REFERENCES users(id),
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- Refresh tokens for JWT auth
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT UNIQUE NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT now()
);
