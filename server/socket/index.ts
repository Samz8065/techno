/* eslint-disable @typescript-eslint/no-explicit-any */
import { Socket, Server as SocketServer } from "socket.io";
import { Server as HttpServer } from "http";
import { logger } from "../utils/logger";
import { verifyToken } from "@clerk/backend";
import { prisma } from "../config/db";

export interface AuthenticatedSocket extends Socket {
  userId?: string;
  userEmail?: string;
}

let ioInstance: SocketServer | null = null;

export function initializeSocket(httpServer: HttpServer) {
  if (ioInstance) return ioInstance;

  const io = new SocketServer(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  // Authentication middleware: read token from handshake.auth.token OR Authorization header
  io.use(async (socket: any, next) => {
    try {
      const token =
        socket.handshake?.auth?.token ||
        socket.handshake?.headers?.authorization?.replace("Bearer ", "");

      if (!token) {
        logger.warn("Socket auth: no token provided");
        return next(new Error("No auth token sent"));
      }

      // Verify Clerk token
      const decoded = await verifyToken(token, {
        secretKey: process.env.CLERK_SECRET_KEY,
      });

      if (!decoded.sub) {
        logger.warn("Socket auth: invalid token payload", { payload: decoded });
        return next(new Error("Invalid Clerk token"));
      }

      // Find matching user in Prisma (ensure `clerkId` exists on your user model)
      const user = await prisma.user.findUnique({
        where: { clerkId: decoded.sub },
      });

      if (!user) {
        logger.warn("Socket auth: user not found in DB", { clerkId: decoded.sub });
        return next(new Error("User not found in database"));
      }

      // Attach user info to socket
      socket.userId = user.id;
      socket.userEmail = user.email;

      logger.info("Socket authenticated", {
        userId: user.id,
        socketId: socket.id,
      });

      return next();
    } catch (err) {
      logger.error("Socket auth failed", err);
      return next(new Error("Auth failed"));
    }
  });

  io.on("connection", (socket: any) => {
    logger.success("Client connected", {
      socketId: socket.id,
      userId: socket.userId,
    });

    // Join board room
    socket.on("board:join", async (boardId: string) => {
      try {
        const board = await prisma.board.findUnique({
          where: { id: boardId },
          include: {
            project: {
              include: {
                workspace: {
                  include: {
                    members: {
                      where: { userId: socket.userId },
                    },
                  },
                },
              },
            },
          },
        });

        if (!board) {
          socket.emit("error", { message: "Board not found" });
          return;
        }

        const hasAccess =
          board.project.workspace.ownerId === socket.userId ||
          (board.project.workspace.members?.length ?? 0) > 0;

        if (!hasAccess) {
          socket.emit("error", { message: "Access denied" });
          return;
        }

        socket.join(`board:${boardId}`);
        logger.info("User joined board room", {
          userId: socket.userId,
          boardId,
        });

        // Notify others in room
        socket.to(`board:${boardId}`).emit("user:joined", {
          userId: socket.userId,
          email: socket.userEmail,
        });

        // Send current active users in room
        const sockets = await io.in(`board:${boardId}`).fetchSockets();
        socket.emit("board:users", {
          count: sockets.length,
          users: sockets.map((s: any) => ({
            userId: s.userId,
            email: s.userEmail,
          })),
        });
      } catch (error) {
        logger.error("Error joining board", error);
        socket.emit("error", { message: "Failed to join board" });
      }
    });

    // Leave board room
    socket.on("board:leave", (boardId: string) => {
      socket.leave(`board:${boardId}`);
      logger.info("User left board room", { userId: socket.userId, boardId });

      socket.to(`board:${boardId}`).emit("user:left", {
        userId: socket.userId,
        email: socket.userEmail,
      });
    });

    // Events that broadcast to room
    socket.on("task:created", (data: { boardId: string; task: any }) => {
      socket.to(`board:${data.boardId}`).emit("task:created", data.task);
      logger.info("Task created event", {
        boardId: data.boardId,
        taskId: data.task?.id,
      });
    });

    socket.on("task:updated", (data: { boardId: string; task: any }) => {
      socket.to(`board:${data.boardId}`).emit("task:updated", data.task);
      logger.info("Task updated event", {
        boardId: data.boardId,
        taskId: data.task?.id,
      });
    });

    socket.on(
      "task:moved",
      (data: {
        boardId: string;
        task: any;
        sourceColumnId: string;
        targetColumnId: string;
      }) => {
        socket.to(`board:${data.boardId}`).emit("task:moved", {
          task: data.task,
          sourceColumnId: data.sourceColumnId,
          targetColumnId: data.targetColumnId,
        });
        logger.info("Task moved event", {
          boardId: data.boardId,
          taskId: data.task?.id,
          from: data.sourceColumnId,
          to: data.targetColumnId,
        });
      }
    );

    socket.on(
      "task:deleted",
      (data: { boardId: string; taskId: string; columnId?: string }) => {
        socket.to(`board:${data.boardId}`).emit("task:deleted", {
          taskId: data.taskId,
          columnId: data.columnId,
        });
        logger.info("Task deleted event", {
          boardId: data.boardId,
          taskId: data.taskId,
        });
      }
    );

    socket.on("column:created", (data: { boardId: string; column: any }) => {
      socket.to(`board:${data.boardId}`).emit("column:created", data.column);
      logger.info("Column created event", {
        boardId: data.boardId,
        columnId: data.column?.id,
      });
    });

    socket.on("column:updated", (data: { boardId: string; column: any }) => {
      socket.to(`board:${data.boardId}`).emit("column:updated", data.column);
      logger.info("Column updated event", {
        boardId: data.boardId,
        columnId: data.column?.id,
      });
    });

    socket.on("column:deleted", (data: { boardId: string; columnId: string }) => {
      socket.to(`board:${data.boardId}`).emit("column:deleted", data.columnId);
      logger.info("Column deleted event", {
        boardId: data.boardId,
        columnId: data.columnId,
      });
    });

    socket.on(
      "user:typing",
      (data: { boardId: string; taskId: string; isTyping: boolean }) => {
        socket.to(`board:${data.boardId}`).emit("user:typing", {
          userId: socket.userId,
          taskId: data.taskId,
          isTyping: data.isTyping,
        });
      }
    );

    socket.on("disconnect", () => {
      logger.info("Client disconnected", {
        socketId: socket.id,
        userId: socket.userId,
      });
    });

    socket.on("error", (error: Error) => {
      logger.error("Socket error", {
        error,
        socketId: socket.id,
        userId: socket.userId,
      });
    });
  });

  logger.success("Socket.IO initialized");
  ioInstance = io;
  return io;
}

export function getIO(): SocketServer {
  if (!ioInstance) {
    throw new Error("Socket.IO not initialized. Call initializeSocket first.");
  }
  return ioInstance;
}

export function setIO(io: SocketServer) {
  ioInstance = io;
}
