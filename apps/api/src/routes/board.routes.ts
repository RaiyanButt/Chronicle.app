import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getBoard, createBoard, createTask, moveTask, getBoardAt } from '../controllers/board.controller';

const router = Router();
router.use(requireAuth);
router.post('/', createBoard);
router.get('/:boardId', getBoard);
router.post('/:boardId/tasks', createTask);
router.post('/:boardId/tasks/:taskId/move', moveTask);
router.get('/:boardId/history', getBoardAt);
export default router;