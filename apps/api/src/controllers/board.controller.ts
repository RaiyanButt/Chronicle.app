import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query } from '../db/pool';
import { appendEvent, loadFromSnapshot, loadEventsAt } from '../services/eventStore';
import { projectBoard } from '../services/boardProjector';
import { io } from '../index';
import { v4 as uuid } from 'uuid';

export async function getBoard(req: AuthRequest, res: Response) {
  const boardId = req.params.boardId as string;
  const { snapshot, events } = await loadFromSnapshot(boardId);
  const base = (snapshot?.state ?? { columns: [], tasks: [] }) as any;
  const state = events.length ? projectBoard(events) : base;
  res.json(state);
}

export async function createBoard(req: AuthRequest, res: Response) {
  const { name, workspaceId } = req.body;
  const boardId = uuid();

  await query(
    `INSERT INTO boards (id, workspace_id, name, created_by) VALUES ($1, $2, $3, $4)`,
    [boardId, workspaceId, name, req.userId]
  );

  const defaultCols = ['To Do', 'In Progress', 'Done'];
  for (let i = 0; i < defaultCols.length; i++) {
    await appendEvent({
      stream_id: boardId,
      type: 'ColumnCreated',
      payload: { columnId: uuid(), title: defaultCols[i], position: i },
      actor_id: req.userId!,
    });
  }

  res.json({ boardId });
}

export async function createTask(req: AuthRequest, res: Response) {
  const boardId = req.params.boardId as string;
  const { title, columnId, position } = req.body;
  const taskId = uuid();

  const event = await appendEvent({
    stream_id: boardId,
    type: 'TaskCreated',
    payload: { taskId, title, columnId, position: position ?? 0 },
    actor_id: req.userId!,
  });

  io.to(`workspace:${boardId}`).emit('event', event);
  res.json({ taskId, event });
}

export async function moveTask(req: AuthRequest, res: Response) {
  const boardId = req.params.boardId as string;
  const taskId = req.params.taskId as string;
  const { fromColumn, toColumn, position } = req.body;

  const event = await appendEvent({
    stream_id: boardId,
    type: 'TaskMoved',
    payload: { taskId, fromColumn, toColumn, position },
    actor_id: req.userId!,
  });

  io.to(`workspace:${boardId}`).emit('event', event);
  res.json({ event });
}

export async function getBoardAt(req: AuthRequest, res: Response) {
  const boardId = req.params.boardId as string;
  const { at } = req.query;
  const events = await loadEventsAt(boardId, new Date(at as string));
  const state = projectBoard(events);
  res.json({ state, eventCount: events.length });
}