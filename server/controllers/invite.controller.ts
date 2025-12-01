import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { logger } from '../utils/logger';
import { ResponseHandler } from '../utils/resonse';
import { NotFoundError, AuthorizationError, ConflictError } from '../utils/errors';
import { asyncHandler } from '../middleware/error.middleware';
import { generateToken } from '../utils/helpers';
import { sendInviteEmail } from '../services/email.service';

/**
 * POST /api/invites
 * Create workspace invite
 */
export const createInvite = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { workspaceId, email, role = 'member' } = req.body;

  if (!workspaceId || !email) {
    return ResponseHandler.badRequest(res, 'Workspace ID and email are required');
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return ResponseHandler.badRequest(res, 'Invalid email format');
  }

  // Validate role
  if (!['owner', 'admin', 'member', 'viewer'].includes(role)) {
    return ResponseHandler.badRequest(res, 'Invalid role');
  }

  // Check if user is admin of workspace
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      members: {
        where: { userId },
      },
    },
  });

  if (!workspace) {
    throw new NotFoundError('Workspace not found');
  }

  const member = workspace.members[0];
  const isOwnerOrAdmin = workspace.ownerId === userId || member?.role === 'admin';

  if (!isOwnerOrAdmin) {
    throw new AuthorizationError('Only workspace owners or admins can send invites');
  }

  // Check if user is already a member
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    const existingMember = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: existingUser.id,
        },
      },
    });

    if (existingMember) {
      throw new ConflictError('User is already a member of this workspace');
    }
  }

  // Check if there's already a pending invite
  const existingInvite = await prisma.workspaceInvite.findFirst({
    where: {
      workspaceId,
      email,
      expiresAt: {
        gt: new Date(),
      },
    },
  });

  if (existingInvite) {
    throw new ConflictError('An invite has already been sent to this email');
  }

  // Generate unique token
  const token = generateToken(32);

  // Create invite (expires in 7 days)
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  const invite = await prisma.workspaceInvite.create({
    data: {
      workspaceId,
      email,
      role,
      token,
      expiresAt,
    },
    include: {
      workspace: {
        select: {
          id: true,
          name: true,
          logoUrl: true,
        },
      },
    },
  });

  logger.success('Workspace invite created', { 
    inviteId: invite.id, 
    workspaceId, 
    email,
    invitedBy: userId 
  });

  // Send email notification
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const inviteUrl = `${baseUrl}/invite/${token}`;
  
  await sendInviteEmail({
    to: email,
    workspaceName: workspace.name,
    inviteUrl,
    inviterName: req.user!.name || undefined,
  });

  return ResponseHandler.created(
    res,
    {
      ...invite,
      inviteUrl,
    },
    'Invite created successfully'
  );
});

/**
 * GET /api/invites/:token
 * Get invite by token (public)
 */
export const getInviteByToken = asyncHandler(async (req: Request, res: Response) => {
  const { token } = req.params;

  const invite = await prisma.workspaceInvite.findUnique({
    where: { token },
    include: {
      workspace: {
        select: {
          id: true,
          name: true,
          description: true,
          logoUrl: true,
          owner: {
            select: {
              name: true,
              avatarUrl: true,
            },
          },
          _count: {
            select: {
              members: true,
              projects: true,
            },
          },
        },
      },
    },
  });

  if (!invite) {
    throw new NotFoundError('Invite not found');
  }

  // Check if expired
  if (new Date() > new Date(invite.expiresAt)) {
    return ResponseHandler.error(res, 'This invite has expired', 410);
  }

  logger.info('Invite retrieved', { token });

  return ResponseHandler.success(res, invite, 'Invite retrieved successfully');
});

/**
 * POST /api/invites/:token/accept
 * Accept workspace invite
 */
export const acceptInvite = asyncHandler(async (req: Request, res: Response) => {
  const { token } = req.params;
  const userId = req.user!.id;
  const userEmail = req.user!.email;

  const invite = await prisma.workspaceInvite.findUnique({
    where: { token },
    include: {
      workspace: true,
    },
  });

  if (!invite) {
    throw new NotFoundError('Invite not found');
  }

  // Check if expired
  if (new Date() > new Date(invite.expiresAt)) {
    return ResponseHandler.error(res, 'This invite has expired', 410);
  }

  // Verify email matches (case-insensitive)
  if (invite.email.toLowerCase() !== userEmail.toLowerCase()) {
    throw new AuthorizationError('This invite was sent to a different email address');
  }

  // Check if already a member
  const existingMember = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId: invite.workspaceId,
        userId: userId,
      },
    },
  });

  if (existingMember) {
    // Delete the invite and return success (already a member)
    await prisma.workspaceInvite.delete({
      where: { id: invite.id },
    });

    return ResponseHandler.success(
      res,
      { workspace: invite.workspace },
      'You are already a member of this workspace'
    );
  }

  // Add user as member and delete invite
  const [member] = await prisma.$transaction([
    prisma.workspaceMember.create({
      data: {
        workspaceId: invite.workspaceId,
        userId: userId,
        role: invite.role,
      },
      include: {
        workspace: {
          include: {
            owner: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
    }),
    prisma.workspaceInvite.delete({
      where: { id: invite.id },
    }),
  ]);

  logger.success('Invite accepted', { 
    inviteId: invite.id, 
    workspaceId: invite.workspaceId,
    userId 
  });

  return ResponseHandler.success(res, member, 'Successfully joined workspace');
});

/**
 * DELETE /api/invites/:id
 * Revoke invite
 */
export const revokeInvite = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const invite = await prisma.workspaceInvite.findUnique({
    where: { id },
    include: {
      workspace: {
        include: {
          members: {
            where: { userId },
          },
        },
      },
    },
  });

  if (!invite) {
    throw new NotFoundError('Invite not found');
  }

  // Check if user is admin
  const member = invite.workspace.members[0];
  const isOwnerOrAdmin = invite.workspace.ownerId === userId || member?.role === 'admin';

  if (!isOwnerOrAdmin) {
    throw new AuthorizationError('Only workspace owners or admins can revoke invites');
  }

  await prisma.workspaceInvite.delete({
    where: { id },
  });

  logger.success('Invite revoked', { inviteId: id, workspaceId: invite.workspaceId });

  return ResponseHandler.success(res, null, 'Invite revoked successfully');
});

/**
 * GET /api/invites/workspace/:workspaceId
 * Get all workspace invites
 */
export const getWorkspaceInvites = asyncHandler(async (req: Request, res: Response) => {
  const { workspaceId } = req.params;
  const userId = req.user!.id;

  // Check if user is admin
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      members: {
        where: { userId },
      },
    },
  });

  if (!workspace) {
    throw new NotFoundError('Workspace not found');
  }

  const member = workspace.members[0];
  const isOwnerOrAdmin = workspace.ownerId === userId || member?.role === 'admin';

  if (!isOwnerOrAdmin) {
    throw new AuthorizationError('Only workspace owners or admins can view invites');
  }

  // Get all pending (non-expired) invites
  const invites = await prisma.workspaceInvite.findMany({
    where: {
      workspaceId,
      expiresAt: {
        gt: new Date(),
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return ResponseHandler.success(res, invites, 'Invites retrieved successfully');
});