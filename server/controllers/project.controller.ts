/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { ResponseHandler } from '../utils/resonse';
import { logger } from '../utils/logger';
import { NotFoundError, AuthorizationError } from '../utils/errors';
import { asyncHandler } from '../middleware/error.middleware';
import { generateProjectKey, generateRandomColor } from '../utils/helpers';

/**
 * GET /api/workspaces/:workspaceId/projects
 * Get all projects in workspace
 */
export const getProjects = asyncHandler(async (req: Request, res: Response) => {
  const { workspaceId } = req.params;
  const userId = req.user!.id;
  const { status } = req.query;

  // Check workspace access
  await checkWorkspaceAccess(workspaceId, userId);

  const whereClause: any = { workspaceId };
  if (status) {
    whereClause.status = status;
  }

  const projects = await prisma.project.findMany({
    where: whereClause,
    include: {
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
      _count: {
        select: {
          boards: true,
          documents: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  logger.info('Projects retrieved', { workspaceId, count: projects.length });

  return ResponseHandler.success(res, projects, 'Projects retrieved successfully');
});

/**
 * POST /api/workspaces/:workspaceId/projects
 * Create project
 */
export const createProject = asyncHandler(async (req: Request, res: Response) => {
  const { workspaceId } = req.params;
  const userId = req.user!.id;
  const { name, description, key, color, iconUrl, startDate, endDate } = req.body;

  if (!name) {
    return ResponseHandler.badRequest(res, 'Project name is required');
  }

  // Check workspace access
  await checkWorkspaceAccess(workspaceId, userId);

  // Generate project key if not provided
  let projectKey = key;
  if (!projectKey) {
    projectKey = generateProjectKey(name);
    // Ensure unique key in workspace
    projectKey = await generateUniqueProjectKey(workspaceId, projectKey);
  } else {
    // Check if key already exists
    const existing = await prisma.project.findUnique({
      where: {
        workspaceId_key: {
          workspaceId,
          key: projectKey,
        },
      },
    });

    if (existing) {
      return ResponseHandler.conflict(res, 'Project key already exists in this workspace');
    }
  }

  const project = await prisma.project.create({
    data: {
      name,
      key: projectKey,
      description,
      workspaceId,
      creatorId: userId,
      color: color || generateRandomColor(),
      iconUrl,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
    },
    include: {
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
      workspace: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  logger.success('Project created', { projectId: project.id, workspaceId, userId });

  return ResponseHandler.created(res, project, 'Project created successfully');
});

/**
 * GET /api/projects/:id
 * Get single project
 */
export const getProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
      workspace: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      boards: {
        select: {
          id: true,
          name: true,
          type: true,
          position: true,
        },
        orderBy: {
          position: 'asc',
        },
      },
      documents: {
        select: {
          id: true,
          title: true,
          type: true,
          createdAt: true,
        },
        take: 5,
        orderBy: {
          updatedAt: 'desc',
        },
      },
      _count: {
        select: {
          boards: true,
          documents: true,
          uploads: true,
        },
      },
    },
  });

  if (!project) {
    throw new NotFoundError('Project not found');
  }

  // Check workspace access
  await checkWorkspaceAccess(project.workspaceId, userId);

  logger.info('Project retrieved', { projectId: id, userId });

  return ResponseHandler.success(res, project, 'Project retrieved successfully');
});

/**
 * PATCH /api/projects/:id
 * Update project
 */
export const updateProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const { name, description, color, iconUrl, startDate, endDate, status } = req.body;

  const project = await prisma.project.findUnique({
    where: { id },
    select: { workspaceId: true },
  });

  if (!project) {
    throw new NotFoundError('Project not found');
  }

  // Check workspace access
  await checkWorkspaceAccess(project.workspaceId, userId);

  const updateData: any = {};
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (color !== undefined) updateData.color = color;
  if (iconUrl !== undefined) updateData.iconUrl = iconUrl;
  if (startDate !== undefined) updateData.startDate = startDate ? new Date(startDate) : null;
  if (endDate !== undefined) updateData.endDate = endDate ? new Date(endDate) : null;
  if (status !== undefined) updateData.status = status;

  const updatedProject = await prisma.project.update({
    where: { id },
    data: updateData,
    include: {
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
    },
  });

  logger.success('Project updated', { projectId: id, userId });

  return ResponseHandler.success(res, updatedProject, 'Project updated successfully');
});

/**
 * DELETE /api/projects/:id
 * Delete project
 */
export const deleteProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const project = await prisma.project.findUnique({
    where: { id },
    select: { workspaceId: true, creatorId: true },
  });

  if (!project) {
    throw new NotFoundError('Project not found');
  }

  // Check workspace admin access
  const workspace = await prisma.workspace.findUnique({
    where: { id: project.workspaceId },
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
  const isCreator = project.creatorId === userId;

  if (!isOwnerOrAdmin && !isCreator) {
    throw new AuthorizationError('Only workspace admins or project creator can delete projects');
  }

  await prisma.project.delete({
    where: { id },
  });

  logger.success('Project deleted', { projectId: id, userId });

  return ResponseHandler.success(res, null, 'Project deleted successfully');
});

/**
 * POST /api/projects/:id/archive
 * Archive project
 */
export const archiveProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const project = await prisma.project.findUnique({
    where: { id },
    select: { workspaceId: true },
  });

  if (!project) {
    throw new NotFoundError('Project not found');
  }

  await checkWorkspaceAccess(project.workspaceId, userId);

  const updatedProject = await prisma.project.update({
    where: { id },
    data: { status: 'archived' },
  });

  logger.success('Project archived', { projectId: id, userId });

  return ResponseHandler.success(res, updatedProject, 'Project archived successfully');
});

/**
 * POST /api/projects/:id/restore
 * Restore archived project
 */
export const restoreProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const project = await prisma.project.findUnique({
    where: { id },
    select: { workspaceId: true },
  });

  if (!project) {
    throw new NotFoundError('Project not found');
  }

  await checkWorkspaceAccess(project.workspaceId, userId);

  const updatedProject = await prisma.project.update({
    where: { id },
    data: { status: 'active' },
  });

  logger.success('Project restored', { projectId: id, userId });

  return ResponseHandler.success(res, updatedProject, 'Project restored successfully');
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

async function generateUniqueProjectKey(workspaceId: string, baseKey: string): Promise<string> {
  let key = baseKey;
  let counter = 1;

  while (
    await prisma.project.findUnique({
      where: {
        workspaceId_key: {
          workspaceId,
          key,
        },
      },
    })
  ) {
    key = `${baseKey}${counter}`;
    counter++;
  }

  return key;
}