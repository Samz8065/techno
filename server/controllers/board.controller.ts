/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { logger } from '../utils/logger';
import { ResponseHandler } from '../utils/resonse';
import { NotFoundError, AuthorizationError } from '../utils/errors';
import { asyncHandler } from '../middleware/error.middleware';

/**
 * GET /api/projects/:projectId/boards
 */
export const getBoards = asyncHandler(async (req: Request, res: Response) => {
  const { projectId } = req.params;
  const userId = req.user!.id;

  // Check project access
  await checkProjectAccess(projectId, userId);

  const boards = await prisma.board.findMany({
    where: { projectId },
    include: {
      _count: {
        select: { columns: true },
      },
    },
    orderBy: { position: 'asc' },
  });

  logger.info('Boards retrieved', { projectId, count: boards.length });

  return ResponseHandler.success(res, boards, 'Boards retrieved successfully');
});

/**
 * POST /api/projects/:projectId/boards
 */
export const createBoard = asyncHandler(async (req: Request, res: Response) => {
  const { projectId } = req.params;
  const userId = req.user!.id;
  const { name, description, type = 'kanban' } = req.body;

  if (!name) {
    return ResponseHandler.badRequest(res, 'Board name is required');
  }

  if (!['kanban', 'list', 'calendar', 'timeline'].includes(type)) {
    return ResponseHandler.badRequest(res, 'Invalid board type');
  }

  // Check project access
  await checkProjectAccess(projectId, userId);

  // Get max position
  const maxPosition = await prisma.board.findMany({
    where: { projectId },
    orderBy: { position: 'desc' },
    take: 1,
  });

  const position = maxPosition.length > 0 ? maxPosition[0].position + 1 : 0;

  // Create board
  const board = await prisma.board.create({
    data: {
      name,
      description,
      projectId,
      type,
      position,
    },
  });

  // If kanban, create default columns
  if (type === 'kanban') {
    await createDefaultColumns(board.id);
  }

  // Fetch complete board with columns
  const completeBoard = await prisma.board.findUnique({
    where: { id: board.id },
    include: {
      columns: {
        orderBy: { position: 'asc' },
      },
    },
  });

  logger.success('Board created', { boardId: board.id, projectId, userId });

  return ResponseHandler.created(res, completeBoard, 'Board created successfully');
});

/**
 * GET /api/boards/:id
 */
export const getBoard = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const board = await prisma.board.findUnique({
    where: { id },
    include: {
      project: {
        select: {
          id: true,
          name: true,
          workspaceId: true,
        },
      },
      columns: {
        include: {
          tasks: {
            include: {
              assignee: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  avatarUrl: true,
                },
              },
              creator: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  avatarUrl: true,
                },
              },
              _count: {
                select: { comments: true },
              },
            },
            orderBy: { position: 'asc' },
          },
          _count: {
            select: { tasks: true },
          },
        },
        orderBy: { position: 'asc' },
      },
    },
  });

  if (!board) {
    throw new NotFoundError('Board not found');
  }

  // Check workspace access via project
  const workspace = await prisma.workspace.findUnique({
    where: { id: board.project.workspaceId },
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
    throw new AuthorizationError('You do not have access to this board');
  }

  logger.info('Board retrieved', { boardId: id, userId });

  return ResponseHandler.success(res, board, 'Board retrieved successfully');
});

/**
 * PATCH /api/boards/:id
 */
export const updateBoard = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const { name, description, type } = req.body;

  const board = await prisma.board.findUnique({
    where: { id },
    include: {
      project: {
        select: { workspaceId: true },
      },
    },
  });

  if (!board) {
    throw new NotFoundError('Board not found');
  }

  // Check access
  await checkProjectAccess(board.projectId, userId);

  const updateData: any = {};
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (type !== undefined) {
    if (!['kanban', 'list', 'calendar', 'timeline'].includes(type)) {
      return ResponseHandler.badRequest(res, 'Invalid board type');
    }
    updateData.type = type;
  }

  const updatedBoard = await prisma.board.update({
    where: { id },
    data: updateData,
  });

  logger.success('Board updated', { boardId: id, userId });

  return ResponseHandler.success(res, updatedBoard, 'Board updated successfully');
});

/**
 * DELETE /api/boards/:id
 */
export const deleteBoard = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const board = await prisma.board.findUnique({
    where: { id },
    include: {
      project: {
        select: { workspaceId: true, creatorId: true },
      },
    },
  });

  if (!board) {
    throw new NotFoundError('Board not found');
  }

  // Check if user is workspace admin or project creator
  const workspace = await prisma.workspace.findUnique({
    where: { id: board.project.workspaceId },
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
  const isCreator = board.project.creatorId === userId;

  if (!isOwnerOrAdmin && !isCreator) {
    throw new AuthorizationError('Only workspace admins or project creator can delete boards');
  }

  await prisma.board.delete({
    where: { id },
  });

  logger.success('Board deleted', { boardId: id, userId });

  return ResponseHandler.success(res, null, 'Board deleted successfully');
});

// Helper Functions

async function checkProjectAccess(projectId: string, userId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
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

  if (!project) {
    throw new NotFoundError('Project not found');
  }

  const hasAccess =
    project.workspace.ownerId === userId || project.workspace.members.length > 0;

  if (!hasAccess) {
    throw new AuthorizationError('You do not have access to this project');
  }

  return project;
}

async function createDefaultColumns(boardId: string) {
  const defaultColumns = [
    { name: 'To Do', position: 0, color: '#94a3b8' },
    { name: 'In Progress', position: 1, color: '#3b82f6' },
    { name: 'Done', position: 2, color: '#10b981' },
  ];

  await prisma.column.createMany({
    data: defaultColumns.map((col) => ({
      ...col,
      boardId,
    })),
  });
}