import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import * as taskController from '../controllers/task.controller';

const router = Router();
router.use(requireAuth);

/**
 * POST /api/columns/:columnId/tasks
 * Create task in column
 */
router.post('/columns/:columnId/tasks', taskController.createTask);

/**
 * GET /api/tasks/:id
 * Get single task
 */
router.get('/:id', taskController.getTask);

/**
 * PATCH /api/tasks/:id
 * Update task
 */
router.patch('/:id', taskController.updateTask);

/**
 * DELETE /api/tasks/:id
 * Delete task
 */
router.delete('/:id', taskController.deleteTask);

/**
 * POST /api/tasks/:id/move
 * Move task to different column/position
 */
router.post('/:id/move', taskController.moveTask);

/**
 * PATCH /api/columns/:id
 * Update column
 */
router.patch('/columns/:id', taskController.updateColumn);

/**
 * DELETE /api/columns/:id
 * Delete column
 */
router.delete('/columns/:id', taskController.deleteColumn);

/**
 * POST /api/columns
 * Create new column in board
 */
router.post('/columns', taskController.createColumn);

export default router;