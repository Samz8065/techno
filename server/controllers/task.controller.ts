/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from "express";
import { prisma } from "../config/db";
import { logger } from "../utils/logger";
import { ResponseHandler } from "../utils/resonse";
import { NotFoundError, AuthorizationError } from "../utils/errors";
import { asyncHandler } from "../middleware/error.middleware";
import { ActivityLog } from "../models/ActivityLog";
import { Notification } from "../models/Notification";
import { getIO } from "../socket";

/**
 * POST /api/columns/:columnId/tasks
 */
export const createTask = asyncHandler(async (req: Request, res: Response) => {
  const { columnId } = req.params;
  const userId = req.user!.id;
  const {
    title,
    description,
    assigneeId,
    priority = "medium",
    dueDate,
    startDate,
    estimate,
    tags = [],
  } = req.body;

  if (!title) {
    return ResponseHandler.badRequest(res, "Task title is required");
  }

  // Get column and check access
  const column = await prisma.column.findUnique({
    where: { id: columnId },
    include: {
      board: {
        include: {
          project: {
            select: { workspaceId: true },
          },
        },
      },
    },
  });

  if (!column) {
    throw new NotFoundError("Column not found");
  }

  await checkWorkspaceAccess(column.board.project.workspaceId, userId);

  // Get max position in column
  const maxPosition = await prisma.task.findMany({
    where: { columnId },
    orderBy: { position: "desc" },
    take: 1,
  });

  const position = maxPosition.length > 0 ? maxPosition[0].position + 1 : 0;

  // Create task
  const task = await prisma.task.create({
    data: {
      title,
      description,
      columnId,
      assigneeId,
      creatorId: userId,
      priority,
      position,
      dueDate: dueDate ? new Date(dueDate) : null,
      startDate: startDate ? new Date(startDate) : null,
      estimate,
      tags,
    },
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
    },
  });

  // Log activity
  await ActivityLog.create({
    entityType: "task",
    entityId: task.id,
    action: "created",
    userId,
    userName: req.user!.name || req.user!.email,
    changes: {},
    metadata: { title: task.title },
  });

  // Notify assignee
  if (assigneeId && assigneeId !== userId) {
    await Notification.create({
      userId: assigneeId,
      type: "assignment",
      title: "New task assigned",
      message: `${req.user!.name || "Someone"} assigned you to "${title}"`,
      actionUrl: `/dashboard/${column.board.project.workspaceId}/projects/${column.board.projectId}/board/${column.boardId}`,
      senderId: userId,
      senderName: req.user!.name || req.user!.email,
    });
  }

  logger.success("Task created", { taskId: task.id, columnId, userId });

  return ResponseHandler.created(res, task, "Task created successfully");
});

/**
 * GET /api/tasks/:id
 */
export const getTask = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const task = await prisma.task.findUnique({
    where: { id },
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
      comments: {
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
        orderBy: {
          createdAt: "desc",
        },
      },
      column: {
        include: {
          board: {
            select: {
              id: true,
              name: true,
              projectId: true,
            },
          },
        },
      },
    },
  });

  if (!task) {
    throw new NotFoundError("Task not found");
  }

  // Check access via column -> board -> project -> workspace
  const board = await prisma.board.findUnique({
    where: { id: task.column.board.id },
    include: {
      project: {
        select: { workspaceId: true },
      },
    },
  });

  if (board) {
    await checkWorkspaceAccess(board.project.workspaceId, userId);
  }

  logger.info("Task retrieved", { taskId: id, userId });

  return ResponseHandler.success(res, task, "Task retrieved successfully");
});

/**
 * PATCH /api/tasks/:id
 */
export const updateTask = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const updates = req.body;

  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      column: {
        include: {
          board: {
            include: {
              project: {
                select: { workspaceId: true },
              },
            },
          },
        },
      },
    },
  });

  if (!task) {
    throw new NotFoundError("Task not found");
  }

  await checkWorkspaceAccess(task.column.board.project.workspaceId, userId);

  const allowedUpdates: any = {};
  const changes: any = {};

  if (updates.title !== undefined) {
    allowedUpdates.title = updates.title;
    if (task.title !== updates.title) {
      changes.title = { old: task.title, new: updates.title };
    }
  }
  if (updates.description !== undefined) {
    allowedUpdates.description = updates.description;
  }
  if (updates.assigneeId !== undefined) {
    allowedUpdates.assigneeId = updates.assigneeId;
    if (task.assigneeId !== updates.assigneeId) {
      changes.assignee = { old: task.assigneeId, new: updates.assigneeId };

      // Notify new assignee
      if (updates.assigneeId && updates.assigneeId !== userId) {
        await Notification.create({
          userId: updates.assigneeId,
          type: "assignment",
          title: "Task assigned to you",
          message: `${req.user!.name || "Someone"} assigned you to "${
            task.title
          }"`,
          actionUrl: `/board/${task.column.boardId}`,
          senderId: userId,
          senderName: req.user!.name || req.user!.email,
        });
      }
    }
  }
  if (updates.priority !== undefined)
    allowedUpdates.priority = updates.priority;
  if (updates.status !== undefined) allowedUpdates.status = updates.status;
  if (updates.dueDate !== undefined) {
    allowedUpdates.dueDate = updates.dueDate ? new Date(updates.dueDate) : null;
  }
  if (updates.startDate !== undefined) {
    allowedUpdates.startDate = updates.startDate
      ? new Date(updates.startDate)
      : null;
  }
  if (updates.estimate !== undefined)
    allowedUpdates.estimate = updates.estimate;
  if (updates.tags !== undefined) allowedUpdates.tags = updates.tags;

  const updatedTask = await prisma.task.update({
    where: { id },
    data: allowedUpdates,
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
    },
  });

  // Log activity if there were changes
  if (Object.keys(changes).length > 0) {
    await ActivityLog.create({
      entityType: "task",
      entityId: id,
      action: "updated",
      userId,
      userName: req.user!.name || req.user!.email,
      changes,
      metadata: { title: task.title },
    });
  }

  logger.success("Task updated", { taskId: id, userId });

  return ResponseHandler.success(res, updatedTask, "Task updated successfully");
});

/**
 * DELETE /api/tasks/:id
 */
export const deleteTask = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      column: {
        include: {
          board: {
            include: {
              project: {
                select: { workspaceId: true },
              },
            },
          },
        },
      },
    },
  });

  if (!task) {
    throw new NotFoundError("Task not found");
  }

  await checkWorkspaceAccess(task.column.board.project.workspaceId, userId);

  await prisma.task.delete({
    where: { id },
  });

  // Log activity
  await ActivityLog.create({
    entityType: "task",
    entityId: id,
    action: "deleted",
    userId,
    userName: req.user!.name || req.user!.email,
    changes: {},
    metadata: { title: task.title },
  });

  logger.success("Task deleted", { taskId: id, userId });

  return ResponseHandler.success(res, null, "Task deleted successfully");
});

/**
 * POST /api/tasks/:id/move
 */
export const moveTask = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const { targetColumnId, newPosition } = req.body;

  if (!targetColumnId || newPosition === undefined) {
    return ResponseHandler.badRequest(
      res,
      "targetColumnId and newPosition are required"
    );
  }

  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      column: {
        include: {
          board: {
            include: {
              project: {
                select: { workspaceId: true },
              },
            },
          },
        },
      },
    },
  });

  if (!task) {
    throw new NotFoundError("Task not found");
  }

  await checkWorkspaceAccess(task.column.board.project.workspaceId, userId);

  const sourceColumnId = task.columnId;
  const oldPosition = task.position;

  // Use transaction for atomicity
  await prisma.$transaction(async (tx) => {
    if (sourceColumnId === targetColumnId) {
      // Moving within same column
      if (newPosition < oldPosition) {
        // Moving up
        await tx.task.updateMany({
          where: {
            columnId: sourceColumnId,
            position: {
              gte: newPosition,
              lt: oldPosition,
            },
          },
          data: {
            position: {
              increment: 1,
            },
          },
        });
      } else if (newPosition > oldPosition) {
        // Moving down
        await tx.task.updateMany({
          where: {
            columnId: sourceColumnId,
            position: {
              gt: oldPosition,
              lte: newPosition,
            },
          },
          data: {
            position: {
              decrement: 1,
            },
          },
        });
      }
    } else {
      // Moving to different column
      // Decrement positions in source column
      await tx.task.updateMany({
        where: {
          columnId: sourceColumnId,
          position: {
            gt: oldPosition,
          },
        },
        data: {
          position: {
            decrement: 1,
          },
        },
      });

      // Increment positions in target column
      await tx.task.updateMany({
        where: {
          columnId: targetColumnId,
          position: {
            gte: newPosition,
          },
        },
        data: {
          position: {
            increment: 1,
          },
        },
      });
    }

    // Update the task
    await tx.task.update({
      where: { id },
      data: {
        columnId: targetColumnId,
        position: newPosition,
      },
    });
  });

  // Fetch updated task
  const updatedTask = await prisma.task.findUnique({
    where: { id },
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
    },
  });

  // Log activity
  await ActivityLog.create({
    entityType: "task",
    entityId: id,
    action: "moved",
    userId,
    userName: req.user!.name || req.user!.email,
    changes: {
      column: { old: sourceColumnId, new: targetColumnId },
      position: { old: oldPosition, new: newPosition },
    },
    metadata: { title: task.title },
  });

  const io = getIO();
  io.to(`board:${task.column.boardId}`).emit("task:moved", {
    task: updatedTask,
    sourceColumnId,
    targetColumnId,
  });

  logger.success("Task moved", {
    taskId: id,
    sourceColumnId,
    targetColumnId,
    userId,
  });

  return ResponseHandler.success(res, updatedTask, "Task moved successfully");
});

/**
 * POST /api/columns
 */
export const createColumn = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { boardId, name, color, limit } = req.body;

    if (!boardId || !name) {
      return ResponseHandler.badRequest(res, "boardId and name are required");
    }

    // Check board access
    const board = await prisma.board.findUnique({
      where: { id: boardId },
      include: {
        project: {
          select: { workspaceId: true },
        },
      },
    });

    if (!board) {
      throw new NotFoundError("Board not found");
    }

    await checkWorkspaceAccess(board.project.workspaceId, userId);

    // Get max position
    const maxPosition = await prisma.column.findMany({
      where: { boardId },
      orderBy: { position: "desc" },
      take: 1,
    });

    const position = maxPosition.length > 0 ? maxPosition[0].position + 1 : 0;

    const column = await prisma.column.create({
      data: {
        name,
        boardId,
        position,
        color,
        limit,
      },
    });

    logger.success("Column created", { columnId: column.id, boardId, userId });

    return ResponseHandler.created(res, column, "Column created successfully");
  }
);

/**
 * PATCH /api/columns/:id
 */
export const updateColumn = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;
    const { name, color, limit } = req.body;

    const column = await prisma.column.findUnique({
      where: { id },
      include: {
        board: {
          include: {
            project: {
              select: { workspaceId: true },
            },
          },
        },
      },
    });

    if (!column) {
      throw new NotFoundError("Column not found");
    }

    await checkWorkspaceAccess(column.board.project.workspaceId, userId);

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (color !== undefined) updateData.color = color;
    if (limit !== undefined) updateData.limit = limit;

    const updatedColumn = await prisma.column.update({
      where: { id },
      data: updateData,
    });

    logger.success("Column updated", { columnId: id, userId });

    return ResponseHandler.success(
      res,
      updatedColumn,
      "Column updated successfully"
    );
  }
);

/**
 * DELETE /api/columns/:id
 */
export const deleteColumn = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    const column = await prisma.column.findUnique({
      where: { id },
      include: {
        _count: {
          select: { tasks: true },
        },
        board: {
          include: {
            project: {
              select: { workspaceId: true },
            },
          },
        },
      },
    });

    if (!column) {
      throw new NotFoundError("Column not found");
    }

    await checkWorkspaceAccess(column.board.project.workspaceId, userId);

    if (column._count.tasks > 0) {
      return ResponseHandler.badRequest(
        res,
        "Cannot delete column with tasks. Please move or delete tasks first."
      );
    }

    await prisma.column.delete({
      where: { id },
    });

    logger.success("Column deleted", { columnId: id, userId });

    return ResponseHandler.success(res, null, "Column deleted successfully");
  }
);

// Helper function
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
    throw new NotFoundError("Workspace not found");
  }

  const hasAccess =
    workspace.ownerId === userId || workspace.members.length > 0;

  if (!hasAccess) {
    throw new AuthorizationError("You do not have access to this workspace");
  }

  return workspace;
}

/**
 * GET /api/tasks/:id/comments
 * Get all comments for a task
 */
export const getComments = asyncHandler(async (req: Request, res: Response) => {
  const { id: taskId } = req.params;
  const userId = req.user!.id;

  // Verify task exists and user has access
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      column: {
        include: {
          board: {
            include: {
              project: {
                select: { workspaceId: true },
              },
            },
          },
        },
      },
    },
  });

  if (!task) {
    throw new NotFoundError("Task not found");
  }

  await checkWorkspaceAccess(task.column.board.project.workspaceId, userId);

  // Fetch comments
  const comments = await prisma.comment.findMany({
    where: { taskId },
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
    orderBy: { createdAt: "desc" },
  });

  logger.info("Comments retrieved", { taskId, count: comments.length, userId });

  return ResponseHandler.success(res, comments, "Comments retrieved successfully");
});

/**
 * POST /api/tasks/:id/comments
 * Create a comment on a task
 */
export const createComment = asyncHandler(async (req: Request, res: Response) => {
  const { id: taskId } = req.params;
  const userId = req.user!.id;
  const { content } = req.body;

  if (!content || !content.trim()) {
    return ResponseHandler.badRequest(res, "Comment content is required");
  }

  // Verify task exists and user has access
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      column: {
        include: {
          board: {
            include: {
              project: {
                select: { workspaceId: true },
              },
            },
          },
        },
      },
    },
  });

  if (!task) {
    throw new NotFoundError("Task not found");
  }

  await checkWorkspaceAccess(task.column.board.project.workspaceId, userId);

  // Create comment
  const comment = await prisma.comment.create({
    data: {
      content: content.trim(),
      taskId,
      userId,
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

  // Log activity
  await ActivityLog.create({
    entityType: "task",
    entityId: taskId,
    action: "commented",
    userId,
    userName: req.user!.name || req.user!.email,
    changes: {},
    metadata: { commentId: comment.id, preview: content.substring(0, 100) },
  });

  // Emit socket event for real-time updates
  const io = getIO();
  io.to(`board:${task.column.boardId}`).emit("comment:created", { taskId, comment });

  logger.success("Comment created", { commentId: comment.id, taskId, userId });

  return ResponseHandler.created(res, comment, "Comment created successfully");
});

/**
 * PATCH /api/tasks/comments/:commentId
 * Update a comment
 */
export const updateComment = asyncHandler(async (req: Request, res: Response) => {
  const { commentId } = req.params;
  const userId = req.user!.id;
  const { content } = req.body;

  if (!content || !content.trim()) {
    return ResponseHandler.badRequest(res, "Comment content is required");
  }

  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    include: {
      task: {
        include: {
          column: {
            include: {
              board: {
                include: {
                  project: {
                    select: { workspaceId: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!comment) {
    throw new NotFoundError("Comment not found");
  }

  // Only the comment author can edit their comment
  if (comment.userId !== userId) {
    throw new AuthorizationError("You can only edit your own comments");
  }

  const updatedComment = await prisma.comment.update({
    where: { id: commentId },
    data: { content: content.trim() },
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

  logger.success("Comment updated", { commentId, userId });

  return ResponseHandler.success(res, updatedComment, "Comment updated successfully");
});

/**
 * DELETE /api/tasks/comments/:commentId
 * Delete a comment
 */
export const deleteComment = asyncHandler(async (req: Request, res: Response) => {
  const { commentId } = req.params;
  const userId = req.user!.id;

  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    include: {
      task: {
        include: {
          column: {
            include: {
              board: {
                include: {
                  project: {
                    select: { workspaceId: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!comment) {
    throw new NotFoundError("Comment not found");
  }

  // Only the comment author can delete their comment
  if (comment.userId !== userId) {
    throw new AuthorizationError("You can only delete your own comments");
  }

  await prisma.comment.delete({
    where: { id: commentId },
  });

  logger.success("Comment deleted", { commentId, userId });

  return ResponseHandler.success(res, null, "Comment deleted successfully");
});

/**
 * GET /api/tasks/:id/activity
 * Get activity log for a task
 */
export const getTaskActivity = asyncHandler(async (req: Request, res: Response) => {
  const { id: taskId } = req.params;
  const userId = req.user!.id;

  // Verify task exists and user has access
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      column: {
        include: {
          board: {
            include: {
              project: {
                select: { workspaceId: true },
              },
            },
          },
        },
      },
    },
  });

  if (!task) {
    throw new NotFoundError("Task not found");
  }

  await checkWorkspaceAccess(task.column.board.project.workspaceId, userId);

  // Fetch activity logs from MongoDB
  const activities = await ActivityLog.find({
    entityType: "task",
    entityId: taskId,
  })
    .sort({ timestamp: -1 })
    .limit(50)
    .lean();

  logger.info("Activity logs retrieved", { taskId, count: activities.length, userId });

  return ResponseHandler.success(res, activities, "Activity logs retrieved successfully");
});

