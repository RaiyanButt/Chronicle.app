import { AppEvent } from './eventStore';

export interface TaskState {
  id: string;
  title: string;
  description?: string;
  columnId: string;
  assigneeId?: string;
  position: number;
  createdAt: string;
}

export interface ColumnState {
  id: string;
  title: string;
  position: number;
}

export interface BoardState {
  columns: ColumnState[];
  tasks: TaskState[];
}

export function projectBoard(events: AppEvent[]): BoardState {
  const state: BoardState = { columns: [], tasks: [] };

  for (const event of events) {
    const p = event.payload as any;

    switch (event.type) {
      case 'ColumnCreated':
        state.columns.push({ id: p.columnId, title: p.title, position: p.position });
        break;
      case 'ColumnRenamed':
        const col = state.columns.find(c => c.id === p.columnId);
        if (col) col.title = p.title;
        break;
      case 'ColumnDeleted':
        state.columns = state.columns.filter(c => c.id !== p.columnId);
        state.tasks = state.tasks.filter(t => t.columnId !== p.columnId);
        break;
      case 'TaskCreated':
        state.tasks.push({
          id: p.taskId,
          title: p.title,
          columnId: p.columnId,
          position: p.position ?? 0,
          createdAt: event.created_at as any,
        });
        break;
      case 'TaskMoved':
        const task = state.tasks.find(t => t.id === p.taskId);
        if (task) { task.columnId = p.toColumn; task.position = p.position; }
        break;
      case 'TaskUpdated':
        const tu = state.tasks.find(t => t.id === p.taskId);
        if (tu) Object.assign(tu, p.changes);
        break;
      case 'TaskAssigned':
        const ta = state.tasks.find(t => t.id === p.taskId);
        if (ta) ta.assigneeId = p.assigneeId;
        break;
      case 'TaskDeleted':
        state.tasks = state.tasks.filter(t => t.id !== p.taskId);
        break;
    }
  }

  state.columns.sort((a, b) => a.position - b.position);
  state.tasks.sort((a, b) => a.position - b.position);
  return state;
}