import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import * as projectController from '../controllers/project.controller';

const router = Router();

// All project routes require authentication
router.use(requireAuth);

/**
 * GET /api/workspaces/:workspaceId/projects
 * Get all projects in a workspace
 */
router.get('/workspaces/:workspaceId/projects', projectController.getProjects);

/**
 * POST /api/workspaces/:workspaceId/projects
 * Create a new project
 */
router.post('/workspaces/:workspaceId/projects', projectController.createProject);

/**
 * GET /api/projects/:id
 * Get single project by ID
 */
router.get('/projects/:id', projectController.getProject);

/**
 * PATCH /api/projects/:id
 * Update project
 */
router.patch('/projects/:id', projectController.updateProject);

/**
 * DELETE /api/projects/:id
 * Delete project
 */
router.delete('/projects/:id', projectController.deleteProject);

/**
 * POST /api/projects/:id/archive
 * Archive project
 */
router.post('/projects/:id/archive', projectController.archiveProject);

/**
 * POST /api/projects/:id/restore
 * Restore archived project
 */
router.post('/projects/:id/restore', projectController.restoreProject);

export default router;