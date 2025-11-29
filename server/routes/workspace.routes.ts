import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import * as  workspaceController  from '../controllers/workspace.controller';

const router = Router();

// All workspace routes require authentication
router.use(requireAuth);

/**
 * GET /api/workspaces
 * Get all workspaces for current user
 */
router.get('/', workspaceController.getWorkspaces);

/**
 * POST /api/workspaces
 * Create a new workspace
 */
router.post('/', workspaceController.createWorkspace);

/**
 * GET /api/workspaces/:id
 * Get single workspace by ID
 */
router.get('/:id', workspaceController.getWorkspace);

/**
 * PATCH /api/workspaces/:id
 * Update workspace
 */
router.patch('/:id', workspaceController.updateWorkspace);

/**
 * DELETE /api/workspaces/:id
 * Delete workspace
 */
router.delete('/:id', workspaceController.deleteWorkspace);

/**
 * GET /api/workspaces/:id/members
 * Get workspace members
 */
router.get('/:id/members', workspaceController.getWorkspaceMembers);

/**
 * POST /api/workspaces/:id/members
 * Add member to workspace
 */
router.post('/:id/members', workspaceController.addWorkspaceMember);

/**
 * PATCH /api/workspaces/:id/members/:memberId
 * Update member role
 */
router.patch('/:id/members/:memberId', workspaceController.updateMemberRole);

/**
 * DELETE /api/workspaces/:id/members/:memberId
 * Remove member from workspace
 */
router.delete('/:id/members/:memberId', workspaceController.removeMember);

export default router;