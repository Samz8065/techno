import express, { Application, Request, Response, NextFunction } from "express";
import { createServer } from "http";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import rateLimit from "express-rate-limit";
import { clerkMiddleware } from "@clerk/express";
import { initializeSocket, setIO } from "./socket";
import { prisma, connectMongoDB, disconnectDatabases } from "./config/db";

dotenv.config({ path: ".env.local" });

const app: Application = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 4000;

// ---------------------------
// MIDDLEWARE (run BEFORE socket init)
// ---------------------------
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

app.use(compression());

// Webhook routes BEFORE body parser
import webhookRoutes from "./routes/webhooks.routes";
app.use(
  "/api/webhooks",
  express.raw({ type: "application/json" }),
  webhookRoutes
);

// Body parsing
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Clerk middleware for JWT auth (HTTP routes)
app.use(clerkMiddleware());

// Logging
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api/", limiter);

// ---------------------------
// SOCKET.IO (initialize AFTER global middleware so handshake sees CORS/headers)
// ---------------------------
const io = initializeSocket(httpServer);
setIO(io);
app.set("io", io);

// ---------------------------
// HEALTH ROUTES
// ---------------------------
app.get("/", (req: Request, res: Response) => {
  res.json({
    success: true,
    message: "Nexus API Server is running",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

app.get("/health", async (req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      success: true,
      status: "healthy",
      services: {
        api: "operational",
        database: "connected",
        socketConnections: io.engine.clientsCount,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: "unhealthy",
      error: "Database connection failed",
    });
  }
});

// ---------------------------
// API ROUTES
// ---------------------------
import authRoutes from "./routes/auth.routes";
import workspaceRoutes from "./routes/workspace.routes";
import inviteRoutes from "./routes/invite.routes";
import projectRoutes from "./routes/project.routes";
import boardRoutes from "./routes/board.routes";
import taskRoutes from "./routes/task.routes";

app.use("/api/invites", inviteRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api", projectRoutes);
app.use("/api", boardRoutes);
app.use("/api/tasks", taskRoutes);

// ---------------------------
// ERROR HANDLING
// ---------------------------
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.path,
  });
});

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error("❌ Server Error:", err);
  res.status(500).json({
    success: false,
    message:
      process.env.NODE_ENV === "development"
        ? err.message
        : "Internal server error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
});

// ---------------------------
// START / SHUTDOWN
// ---------------------------
async function startServer() {
  try {
    console.log("🚀 Starting Nexus API Server...\n");
    console.log("📦 Connecting to databases...");
    await prisma.$connect();
    console.log("✅ PostgreSQL connected");

    if (process.env.MONGODB_URI) {
      await connectMongoDB();
    } else {
      console.log(
        "⚠️  MongoDB URI not configured - skipping MongoDB connection"
      );
    }

    httpServer.listen(PORT, () => {
      console.log("\n" + "=".repeat(50));
      console.log(`🎉 Nexus API Server is running!`);
      console.log(`📍 URL: http://localhost:${PORT}`);
      console.log(`🌐 Environment: ${process.env.NODE_ENV || "development"}`);
      console.log(`🔌 Socket.io: Ready`);
      console.log("=".repeat(50) + "\n");
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

process.on("SIGTERM", async () => {
  console.log("\n🛑 SIGTERM received. Starting graceful shutdown...");
  httpServer.close(async () => {
    console.log("🔌 HTTP server closed");
    await disconnectDatabases();
    console.log("👋 Graceful shutdown complete");
    process.exit(0);
  });
});

process.on("SIGINT", async () => {
  console.log("\n🛑 SIGINT received. Starting graceful shutdown...");
  httpServer.close(async () => {
    console.log("🔌 HTTP server closed");
    await disconnectDatabases();
    console.log("👋 Graceful shutdown complete");
    process.exit(0);
  });
});

// Start server if run directly
import { fileURLToPath } from "url";
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  startServer();
}

export { app, io, httpServer };
