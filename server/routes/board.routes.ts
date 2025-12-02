import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import * as boardController from '../controllers/board.controller';

const router = Router();

// All routes require authentication
router.use(requireAuth);

/**
 * GET /api/projects/:projectId/boards
 * Get all boards in a project
 */
router.get('/projects/:projectId/boards', boardController.getBoards);

/**
 * POST /api/projects/:projectId/boards
 * Create new board
 */
router.post('/projects/:projectId/boards', boardController.createBoard);

/**
 * GET /api/boards/:id
 * Get single board with columns and tasks
 */
router.get('/boards/:id', boardController.getBoard);

/**
 * PATCH /api/boards/:id
 * Update board
 */
router.patch('/boards/:id', boardController.updateBoard);

/**
 * DELETE /api/boards/:id
 * Delete board
 */
router.delete('/boards/:id', boardController.deleteBoard);

export default router;