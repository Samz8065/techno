import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import * as inviteController from '../controllers/invite.controller';

const router = Router();

/**
 * POST /api/invites
 * Create a new workspace invite (requires auth & admin)
 */
router.post('/', requireAuth, inviteController.createInvite);

/**
 * GET /api/invites/:token
 * Get invite details by token (no auth required - public link)
 */
router.get('/:token', inviteController.getInviteByToken);

/**
 * POST /api/invites/:token/accept
 * Accept workspace invite (requires auth)
 */
router.post('/:token/accept', requireAuth, inviteController.acceptInvite);

/**
 * DELETE /api/invites/:id
 * Revoke/delete invite (requires auth & admin)
 */
router.delete('/:id', requireAuth, inviteController.revokeInvite);

/**
 * GET /api/workspaces/:workspaceId/invites
 * Get all pending invites for a workspace (requires auth & admin)
 */
router.get('/workspace/:workspaceId', requireAuth, inviteController.getWorkspaceInvites);

export default router;