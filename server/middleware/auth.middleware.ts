/* eslint-disable @typescript-eslint/no-namespace */
import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/db";
import { logger } from "../utils/logger";
import { ResponseHandler } from "../utils/resonse";
import { getAuth } from "@clerk/express";

// Extend Express Request typings
declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        sessionId: string;
      };
      user?: {
        id: string;
        clerkId: string;
        email: string;
        name: string | null;
        avatarUrl: string | null;
      };
    }
  }
}

/**
 * ⛔ Require Auth Middleware
 * - Rejects request if user is not authenticated
 */
export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId, sessionId } = getAuth(req);

    if (!userId) {
      return ResponseHandler.unauthorized(res, "Unauthorized");
    }

    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
      select: {
        id: true,
        clerkId: true,
        email: true,
        name: true,
        avatarUrl: true,
      },
    });

    if (!user) {
      logger.error("User not found in DB", { userId });
      return ResponseHandler.unauthorized(res, "User not found");
    }

    req.auth = { userId, sessionId: sessionId as string };
    req.user = user;

    next();
  } catch (err) {
    logger.error("Auth middleware error", err);
    return ResponseHandler.error(res, "Authentication failed", 500);
  }
};

/**
 * 🟦 Optional Auth Middleware
 * - Doesn't reject request if user isn't authenticated
 * - Just adds user object if valid token exists
 */
export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId, sessionId } = getAuth(req);

    if (userId) {
      const user = await prisma.user.findUnique({
        where: { clerkId: userId },
        select: {
          id: true,
          clerkId: true,
          email: true,
          name: true,
          avatarUrl: true,
        },
      });

      if (user) {
        req.auth = { userId, sessionId: sessionId as string };
        req.user = user;
      }
    }
  } catch (err) {
    logger.debug("Optional auth failed (ignored)", err);
  }

  next();
};
