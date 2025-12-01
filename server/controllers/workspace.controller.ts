/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { ResponseHandler } from '../utils/resonse';
import { logger } from '../utils/logger';
import { NotFoundError, AuthorizationError, ConflictError } from '../utils/errors';
import { asyncHandler } from '../middleware/error.middleware';
import { generateSlug } from '../utils/helpers';

/**
 * GET /api/workspaces
 * Get all workspaces for current user
 */
export const getWorkspaces = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const workspaces = await prisma.workspace.findMany({
    where: {
      OR: [
        { ownerId: userId },
        {
          members: {
            some: {
              userId: userId,
            },
          },
        },
      ],
    },
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
      },
      _count: {
        select: {
          projects: true,
          members: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  logger.info('Workspaces retrieved', { userId, count: workspaces.length });

  return ResponseHandler.success(res, workspaces, 'Workspaces retrieved successfully');
});

/**
 * POST /api/workspaces
 * Create a new workspace
 */
export const createWorkspace = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { name, description } = req.body;

  if (!name) {
    return ResponseHandler.badRequest(res, 'Workspace name is required');
  }

  // Generate unique slug
  const slug = await generateUniqueSlug(name);

  const workspace = await prisma.workspace.create({
    data: {
      name,
      slug,
      description,
      ownerId: userId,
      members: {
        create: {
          userId: userId,
          role: 'owner',
        },
      },
    },
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
      },
    },
  });

  logger.success('Workspace created', { workspaceId: workspace.id, userId });

  return ResponseHandler.created(res, workspace, 'Workspace created successfully');
});

/**
 * GET /api/workspaces/:id
 * Get single workspace
 */
export const getWorkspace = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const workspace = await prisma.workspace.findUnique({
    where: { id },
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
      },
      projects: {
        orderBy: { createdAt: 'desc' },
        include: {
          creator: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
          _count: {
            select: {
              boards: true,
              documents: true,
              uploads: true,
            },
          },
        },
      },
      _count: {
        select: {
          projects: true,
          members: true,
        },
      },
    },
  });

  if (!workspace) {
    throw new NotFoundError('Workspace not found');
  }

  // Check if user has access
  const hasAccess = workspace.ownerId === userId || workspace.members.some(m => m.userId === userId);
  if (!hasAccess) {
    throw new AuthorizationError('You do not have access to this workspace');
  }

  logger.info('Workspace retrieved', { workspaceId: id, userId });

  return ResponseHandler.success(res, workspace, 'Workspace retrieved successfully');
});


/**
 * PATCH /api/workspaces/:id
 * Update workspace
 */
export const updateWorkspace = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const { name, description, logoUrl } = req.body;

  const workspace = await prisma.workspace.findUnique({
    where: { id },
    include: {
      members: {
        where: { userId },
      },
    },
  });

  if (!workspace) {
    throw new NotFoundError('Workspace not found');
  }

  // Check if user is owner or admin
  const member = workspace.members[0];
  const isOwnerOrAdmin = workspace.ownerId === userId || member?.role === 'admin';

  if (!isOwnerOrAdmin) {
    throw new AuthorizationError('Only workspace owners or admins can update workspace settings');
  }

  const updateData: any = {};
  if (name) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (logoUrl !== undefined) updateData.logoUrl = logoUrl;

  const updatedWorkspace = await prisma.workspace.update({
    where: { id },
    data: updateData,
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
      },
    },
  });

  logger.success('Workspace updated', { workspaceId: id, userId });

  return ResponseHandler.success(res, updatedWorkspace, 'Workspace updated successfully');
});

/**
 * DELETE /api/workspaces/:id
 * Delete workspace (owner only)
 */
export const deleteWorkspace = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const workspace = await prisma.workspace.findUnique({
    where: { id },
  });

  if (!workspace) {
    throw new NotFoundError('Workspace not found');
  }

  if (workspace.ownerId !== userId) {
    throw new AuthorizationError('Only the workspace owner can delete the workspace');
  }

  await prisma.workspace.delete({
    where: { id },
  });

  logger.success('Workspace deleted', { workspaceId: id, userId });

  return ResponseHandler.success(res, null, 'Workspace deleted successfully');
});

/**
 * GET /api/workspaces/:id/members
 * Get workspace members
 */
export const getWorkspaceMembers = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  // Check access
  await checkWorkspaceAccess(id, userId);

  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId: id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          createdAt: true,
        },
      },
    },
    orderBy: {
      joinedAt: 'asc',
    },
  });

  return ResponseHandler.success(res, members, 'Members retrieved successfully');
});

/**
 * POST /api/workspaces/:id/members
 * Add member to workspace
 */
export const addWorkspaceMember = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const { email, role = 'member' } = req.body;

  if (!email) {
    return ResponseHandler.badRequest(res, 'Email is required');
  }

  // Check if user is admin
  await checkWorkspaceAdmin(id, userId);

  // Find user by email
  const userToAdd = await prisma.user.findUnique({
    where: { email },
  });

  if (!userToAdd) {
    throw new NotFoundError('User not found');
  }

  // Check if already a member
  const existingMember = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId: id,
        userId: userToAdd.id,
      },
    },
  });

  if (existingMember) {
    throw new ConflictError('User is already a member of this workspace');
  }

  const member = await prisma.workspaceMember.create({
    data: {
      workspaceId: id,
      userId: userToAdd.id,
      role,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
    },
  });

  logger.success('Member added to workspace', { workspaceId: id, newMemberId: userToAdd.id });

  return ResponseHandler.created(res, member, 'Member added successfully');
});

/**
 * PATCH /api/workspaces/:id/members/:memberId
 * Update member role
 */
export const updateMemberRole = asyncHandler(async (req: Request, res: Response) => {
  const { id, memberId } = req.params;
  const userId = req.user!.id;
  const { role } = req.body;

  if (!role || !['owner', 'admin', 'member', 'viewer'].includes(role)) {
    return ResponseHandler.badRequest(res, 'Valid role is required (owner, admin, member, viewer)');
  }

  // Check if user is admin
  await checkWorkspaceAdmin(id, userId);

  const member = await prisma.workspaceMember.findUnique({
    where: { id: memberId },
  });

  if (!member || member.workspaceId !== id) {
    throw new NotFoundError('Member not found');
  }

  const updatedMember = await prisma.workspaceMember.update({
    where: { id: memberId },
    data: { role },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
    },
  });

  logger.success('Member role updated', { workspaceId: id, memberId, newRole: role });

  return ResponseHandler.success(res, updatedMember, 'Member role updated successfully');
});

/**
 * DELETE /api/workspaces/:id/members/:memberId
 * Remove member from workspace
 */
export const removeMember = asyncHandler(async (req: Request, res: Response) => {
  const { id, memberId } = req.params;
  const userId = req.user!.id;

  // Check if user is admin
  await checkWorkspaceAdmin(id, userId);

  const member = await prisma.workspaceMember.findUnique({
    where: { id: memberId },
    include: {
      workspace: true,
    },
  });

  if (!member || member.workspaceId !== id) {
    throw new NotFoundError('Member not found');
  }

  // Cannot remove workspace owner
  if (member.workspace.ownerId === member.userId) {
    throw new AuthorizationError('Cannot remove workspace owner');
  }

  await prisma.workspaceMember.delete({
    where: { id: memberId },
  });

  logger.success('Member removed from workspace', { workspaceId: id, memberId });

  return ResponseHandler.success(res, null, 'Member removed successfully');
});

// ══════════════════════════════════════════════
// HELPER FUNCTIONS
// ══════════════════════════════════════════════

async function checkWorkspaceAccess(workspaceId: string, userId: string) {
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

  const hasAccess = workspace.ownerId === userId || workspace.members.length > 0;

  if (!hasAccess) {
    throw new AuthorizationError('You do not have access to this workspace');
  }

  return workspace;
}

async function checkWorkspaceAdmin(workspaceId: string, userId: string) {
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
    throw new AuthorizationError('Only workspace owners or admins can perform this action');
  }

  return workspace;
}

async function generateUniqueSlug(name: string): Promise<string> {
  let slug = generateSlug(name);
  let counter = 1;

  while (await prisma.workspace.findUnique({ where: { slug } })) {
    slug = `${generateSlug(name)}-${counter}`;
    counter++;
  }

  return slug;
}