/* eslint-disable @typescript-eslint/no-namespace */
import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/db";
import { logger } from "../utils/logger";
import { ResponseHandler } from "../utils/resonse";
import { getAuth, clerkClient } from "@clerk/express";

// Extend Express Request typings
declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        sessionId: string | null;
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
 * Rejects request if unauthenticated
 */
export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const auth = req.auth ?? getAuth(req);

    
    if (!auth.userId) {
      return ResponseHandler.unauthorized(res, "Unauthorized");
    }

    let user = await prisma.user.findUnique({
      where: { clerkId: auth.userId },
      select: {
        id: true,
        clerkId: true,
        email: true,
        name: true,
        avatarUrl: true,
      },
    });

    if (!user) {
      logger.info(`User ${auth.userId} not in DB — creating via JIT provisioning...`);

      try {
        const clerkUser = await clerkClient.users.getUser(auth.userId);
        const email = clerkUser.emailAddresses?.[0]?.emailAddress ?? "";
        const name = `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() || "User";
        const avatarUrl = clerkUser.imageUrl ?? null;

        user = await prisma.user.create({
          data: { clerkId: auth.userId, email, name, avatarUrl },
          select: {
            id: true,
            clerkId: true,
            email: true,
            name: true,
            avatarUrl: true,
          },
        });

        logger.info(`🆕 User ${auth.userId} synced to DB via JIT provisioning`);
      } catch (createError) {
        logger.error("Failed to create user via JIT provisioning", createError);
        return ResponseHandler.error(res, "Failed to sync user", 500);
      }
    }

    req.auth = { userId: auth.userId, sessionId: auth.sessionId ?? null };
    req.user = user;

    next();
  } catch (err) {
    logger.error("Auth middleware error", err);
    return ResponseHandler.error(res, "Authentication failed", 500);
  }
};

/**
 * 🟦 Optional Auth Middleware
 * Does NOT block unauthenticated requests
 */
export const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const auth = req.auth ?? getAuth(req);

    if (auth.userId) {
      let user = await prisma.user.findUnique({
        where: { clerkId: auth.userId },
        select: {
          id: true,
          clerkId: true,
          email: true,
          name: true,
          avatarUrl: true,
        },
      });

      if (!user) {
        logger.info(`User ${auth.userId} not in DB — creating via JIT provisioning...`);

        try {
          const clerkUser = await clerkClient.users.getUser(auth.userId);
          const email = clerkUser.emailAddresses?.[0]?.emailAddress ?? "";
          const name = `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() || "User";
          const avatarUrl = clerkUser.imageUrl ?? null;

          user = await prisma.user.create({
            data: { clerkId: auth.userId, email, name, avatarUrl },
            select: {
              id: true,
              clerkId: true,
              email: true,
              name: true,
              avatarUrl: true,
            },
          });

          logger.info(`🆕 User ${auth.userId} synced to DB via JIT provisioning`);
        } catch (createError) {
          logger.debug("Optional auth: Failed to create user, ignoring", createError);
        }
      }

      if (user) {
        req.auth = { userId: auth.userId, sessionId: auth.sessionId ?? null };
        req.user = user;
      }
    }
  } catch (err) {
    logger.debug("Optional auth failed but ignored", err);
  }

  next();
};
