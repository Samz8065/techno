import { Router, Request, Response } from "express";
import { clerkClient } from "@clerk/express";
import { requireAuth } from "../middleware/auth.middleware";
import { prisma } from "../config/db";
import { logger } from "../utils/logger";
import { ResponseHandler } from "../utils/resonse";

const router = Router();

/**
 * GET /api/auth/me
 * Ensures user exists in DB and returns user info.
 */
router.get("/me", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.auth?.userId;

    if (!userId) {
      return ResponseHandler.unauthorized(res, "Unauthorized");
    }

    let user = await prisma.user.findUnique({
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
      logger.info(`User ${userId} not in DB — creating...`);

      const clerkUser = await clerkClient.users.getUser(userId);
      const email = clerkUser.emailAddresses?.[0]?.emailAddress ?? "";
      const name = `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() || "User";
      const avatarUrl = clerkUser.imageUrl ?? null;

      user = await prisma.user.create({
        data: { clerkId: userId, email, name, avatarUrl },
        select: {
          id: true,
          clerkId: true,
          email: true,
          name: true,
          avatarUrl: true,
        },
      });

      logger.info(`🆕 User ${userId} synced to DB`);
    }

    return ResponseHandler.success(res, user, "User retrieved successfully");
  } catch (error) {
    logger.error("Failed retrieving current user", error);
    return ResponseHandler.error(res, "Internal server error", 500);
  }
});

export default router;
