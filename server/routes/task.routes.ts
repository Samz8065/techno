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
 * GET /api/tasks/:id/comments
 * Get all comments for a task
 */
router.get('/:id/comments', taskController.getComments);

/**
 * POST /api/tasks/:id/comments
 * Create a comment on a task
 */
router.post('/:id/comments', taskController.createComment);

/**
 * GET /api/tasks/:id/activity
 * Get activity log for a task
 */
router.get('/:id/activity', taskController.getTaskActivity);

/**
 * PATCH /api/tasks/comments/:commentId
 * Update a comment
 */
router.patch('/comments/:commentId', taskController.updateComment);

/**
 * DELETE /api/tasks/comments/:commentId
 * Delete a comment
 */
router.delete('/comments/:commentId', taskController.deleteComment);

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