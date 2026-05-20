import { query } from '../db/pool';
import { v4 as uuid } from 'uuid';

export interface AppEvent {
  id?: string;
  stream_id: string;
  type: string;
  payload: Record<string, unknown>;
  actor_id: string;
  created_at?: Date;
}

export interface Snapshot {
  stream_id: string;
  state: Record<string, unknown>;
  as_of: Date;
}

// Append a new event to a stream
export async function appendEvent(event: AppEvent): Promise<AppEvent> {
  const [row] = await query<AppEvent>(
    `INSERT INTO events (stream_id, type, payload, actor_id)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [event.stream_id, event.type, event.payload, event.actor_id]
  );
  return row;
}

// Load all events for a stream (full replay)
export async function loadEvents(streamId: string): Promise<AppEvent[]> {
  return query<AppEvent>(
    `SELECT * FROM events WHERE stream_id = $1 ORDER BY created_at ASC`,
    [streamId]
  );
}

// Time-travel: load events up to a specific point in time
export async function loadEventsAt(streamId: string, asOf: Date): Promise<AppEvent[]> {
  return query<AppEvent>(
    `SELECT * FROM events
     WHERE stream_id = $1 AND created_at <= $2
     ORDER BY created_at ASC`,
    [streamId, asOf]
  );
}

// Save a snapshot (called periodically to avoid full replays)
export async function saveSnapshot(snapshot: Snapshot): Promise<void> {
  await query(
    `INSERT INTO snapshots (stream_id, state, as_of)
     VALUES ($1, $2, $3)
     ON CONFLICT (stream_id) DO UPDATE SET state = $2, as_of = $3`,
    [snapshot.stream_id, snapshot.state, snapshot.as_of]
  );
}

// Load latest snapshot for a stream
export async function loadSnapshot(streamId: string): Promise<Snapshot | null> {
  const rows = await query<Snapshot>(
    `SELECT * FROM snapshots WHERE stream_id = $1 ORDER BY as_of DESC LIMIT 1`,
    [streamId]
  );
  return rows[0] ?? null;
}

// Efficient: load snapshot + only events after it
export async function loadFromSnapshot(
  streamId: string
): Promise<{ snapshot: Snapshot | null; events: AppEvent[] }> {
  const snapshot = await loadSnapshot(streamId);
  const events = snapshot
    ? await query<AppEvent>(
        `SELECT * FROM events WHERE stream_id = $1 AND created_at > $2 ORDER BY created_at ASC`,
        [streamId, snapshot.as_of]
      )
    : await loadEvents(streamId);
  return { snapshot, events };
}
