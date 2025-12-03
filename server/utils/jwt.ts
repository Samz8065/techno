import { clerkMiddleware as clerkMiddlewareFactory, requireAuth, clerkClient } from "@clerk/express";
import express, { Request, Response } from "express";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        sessionId: string | null;
      };
    }
  }
}

// Ensure environment variables are present
if (!process.env.CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) {
  throw new Error("Missing Clerk environment variables");
}

// Initialize Clerk middleware
export const clerkMiddleware = clerkMiddlewareFactory();

// Example protected route
export const protectedRouter = express.Router();

protectedRouter.get("/auth-check", requireAuth(), async (req: Request, res: Response) => {
  // Use built-in request auth context
  const userId = req.auth?.userId;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const user = await clerkClient.users.getUser(userId);
    
    res.json({
      userId: userId,
      email: user.emailAddresses[0]?.emailAddress
    });
  } catch (error) {
    console.error("Error fetching user details:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});
