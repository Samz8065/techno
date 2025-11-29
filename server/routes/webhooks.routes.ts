/* eslint-disable @typescript-eslint/no-explicit-any */
import { Router, Request, Response } from "express";
import { Webhook } from "svix";
import {prisma} from "../config/db";
import { logger } from "../utils/logger";
import { ResponseHandler } from "../utils/resonse";

const router = Router();

// Forces dev mode behavior unless explicitly PRODUCTION
const isDev =
  !process.env.NODE_ENV ||
  process.env.NODE_ENV.toLowerCase().trim() === "development";

logger.info(`Clerk Webhook Route Loaded — Dev Mode: ${isDev}`);

interface ClerkWebhookEvent {
  type: string;
  data: any;
}

router.post("/clerk", async (req: Request, res: Response) => {
  try {


    const payload = req.body.toString("utf8");
    let evt: ClerkWebhookEvent;

    if (isDev) {
      logger.warn("DEV MODE: Skipping Svix signature verification");
      evt = JSON.parse(payload) as ClerkWebhookEvent;
    } else {
      const svixId = req.headers["svix-id"] as string;
      const svixTimestamp = req.headers["svix-timestamp"] as string;
      const svixSignature = req.headers["svix-signature"] as string;

      if (!svixId || !svixTimestamp || !svixSignature) {
        return ResponseHandler.badRequest(res, "Missing Svix headers");
      }

      const secret = process.env.CLERK_WEBHOOK_SECRET;
      if (!secret) {
        return ResponseHandler.error(
          res,
          "CLERK_WEBHOOK_SECRET missing",
          500
        );
      }

      const wh = new Webhook(secret);
      evt = wh.verify(payload, {
        "svix-id": svixId,
        "svix-timestamp": svixTimestamp,
        "svix-signature": svixSignature,
      }) as ClerkWebhookEvent;
    }

    logger.info(`Webhook received: ${evt.type}`);

    switch (evt.type) {
      case "user.created":
        await createUser(evt.data);
        break;

      case "user.updated":
        await updateUser(evt.data);
        break;

      case "user.deleted":
        await deleteUser(evt.data);
        break;

      default:
        logger.warn(`Unhandled Clerk event: ${evt.type}`);
    }

    return ResponseHandler.success(res, {}, "Webhook processed");
  } catch (error:any) {
    logger.error("Webhook failed", error);
    return ResponseHandler.error(res, error, 500);
  }
});

// handlers
async function createUser(data: any) {
  const email = data.email_addresses?.[0]?.email_address || null;

  await prisma.user.create({
    data: {
      clerkId: data.id,
      email,
      name: `${data.first_name || ""} ${data.last_name || ""}`.trim(),
      avatarUrl: data.image_url,
    },
  });
}

async function updateUser(data: any) {
  const email = data.email_addresses?.[0]?.email_address || null;

  await prisma.user.update({
    where: { clerkId: data.id },
    data: {
      email,
      name: `${data.first_name || ""} ${data.last_name || ""}`.trim(),
      avatarUrl: data.image_url,
    },
  });
}

async function deleteUser(data: any) {
  await prisma.user.delete({
    where: { clerkId: data.id },
  });
}

export default router;
