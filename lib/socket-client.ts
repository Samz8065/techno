/* eslint-disable @typescript-eslint/no-explicit-any */
import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export interface SocketConfig {
  url: string;
  token: string;
}

export function initializeSocket({ url, token }: SocketConfig): Socket {
  // Reuse existing connected socket
  if (socket?.connected) {
    console.log("✅ Using existing socket connection");
    return socket;
  }

  // Clean up any stale socket
  if (socket) {
    try {
      socket.disconnect();
    } catch (e) {
      console.log("⚠️  Error disconnecting stale socket:", e);
    }
    socket = null;
  }

  console.log("🔄 Initializing new socket connection to:", url);

  socket = io(url, {
    auth: { token },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: Infinity,
    timeout: 20000,
  });

  socket.on("connect", () => {
    console.log("✅ Socket connected:", socket?.id);
  });

  socket.on("connect_error", (error: any) => {
    console.error("❌ Socket connection error:", error?.message || error);
    console.error("Error object:", error);
  });

  socket.on("disconnect", (reason) => {
    console.log("🔌 Socket disconnected:", reason);
    // If server forcibly disconnected us, try reconnecting
    if (reason === "io server disconnect") {
      socket?.connect();
    }
  });

  socket.on("reconnect_attempt", (attemptNumber) => {
    console.log("🔄 Reconnection attempt", attemptNumber);
  });

  socket.on("reconnect", (attemptNumber) => {
    console.log("🔄 Reconnected after", attemptNumber, "attempts");
  });

  socket.on("error", (error: any) => {
    console.error("❌ Socket error:", error);
  });

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket() {
  if (!socket) return;
  try {
    socket.disconnect();
  } catch (e) {
      console.log("⚠️  Error disconnecting stale socket:", e);

  }
  socket = null;
}
