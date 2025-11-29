import { Router, Request, Response } from 'express';
import { requireAuth as requireAuthMiddleware } from '@clerk/express';
import { clerkClient } from '@clerk/clerk-sdk-node';
import { prisma } from '../config/db';
import { logger } from '../utils/logger';
import { ResponseHandler } from '../utils/resonse';

const router = Router();

/**
 * GET /api/auth/me
 * Get current authenticated user.
 * If user exists in Clerk but not in Postgres (e.g. Passkey signup), create them.
 */
router.get('/me', requireAuthMiddleware(), async (req: Request, res: Response) => {
  try {
    const userId = req.auth?.userId;

    if (!userId) {
      return ResponseHandler.unauthorized(res, 'Unauthorized');
    }

    // 1. Try to find user in Postgres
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

    // 2. If user missing, fetch from Clerk and create in Postgres
    if (!user) {
      logger.info(`User ${userId} missing in DB. Fetching from Clerk...`);

      const clerkUser = await clerkClient.users.getUser(userId);
      const email = clerkUser.emailAddresses[0]?.emailAddress || '';
      const name = `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || 'User';
      const avatarUrl = clerkUser.imageUrl;

      user = await prisma.user.create({
        data: {
          clerkId: userId,
          email,
          name,
          avatarUrl,
        },
        select: {
          id: true,
          clerkId: true,
          email: true,
          name: true,
          avatarUrl: true,
        },
      });

      logger.info(`User ${userId} created in DB via /me route`);
    }

    // 3. Return user
    return ResponseHandler.success(res, user, 'User retrieved successfully');
  } catch (error) {
    logger.error('Failed to get/create current user', error);
    return ResponseHandler.error(res, 'Failed to retrieve user', 500);
  }
});


export default router;