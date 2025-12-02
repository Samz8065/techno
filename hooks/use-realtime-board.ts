/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useBoardStore } from "@/store/use-board-store";
import { initializeSocket, disconnectSocket } from "@/lib/socket-client";
import { toast } from "sonner";
import type { Task, Column } from "@/types/board";

interface RealtimeEvent {
  userId?: string;
  userEmail?: string;
}

export function useRealtimeBoard(boardId: string | null) {
  const { getToken } = useAuth();
  const socketRef = useRef<any>(null);
  const boardIdRef = useRef<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const {
    addTask,
    updateTask,
    removeTask,
    moveTask,
    addColumn,
    updateColumn,
    removeColumn,
    columns,
  } = useBoardStore();

  useEffect(() => {
    if (!boardId) {
      // Cleanup when no board is selected
      if (socketRef.current) {
        if (boardIdRef.current)
          socketRef.current.emit("board:leave", boardIdRef.current);
        disconnectSocket();
        socketRef.current = null;
      }
      Promise.resolve().then(() => setIsConnected(false));
      return;
    }

    const setupSocket = async () => {
      try {
        const token = await getToken();
        if (!token) return console.error("No auth token available");

        // Initialize socket if it doesn’t exist
        if (!socketRef.current) {
          const socket = initializeSocket({
            url: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000",
            token,
          });
          socketRef.current = socket;

          // Connection events
          socket.on("connect", () => setIsConnected(true));
          socket.on("disconnect", () => setIsConnected(false));
          socket.on("connect_error", (err: any) =>
            console.error("Socket connection error:", err.message)
          );

          // Refresh token on reconnect
          socket.on("reconnect_attempt", async () => {
            const freshToken = await getToken();
            socket.emit("auth:update", freshToken);
          });
        }

        const socket = socketRef.current;

        // Leave previous board if switching boards
        if (boardIdRef.current && boardIdRef.current !== boardId) {
          socket.emit("board:leave", boardIdRef.current);
        }

        // Join current board
        socket.emit("board:join", boardId);
        boardIdRef.current = boardId;

        // -------------------------
        // TASK EVENTS
        // -------------------------
        socket.on("task:created", (task: Task) => {
          addTask(task);
          toast.info(`New task: ${task.title}`, {
            description: `Created by ${task.creator?.name || "someone"}`,
          });
        });

        socket.on("task:updated", (task: Task) => {
          updateTask(task.id, task);
        });

        socket.on(
          "task:moved",
          ({ task, sourceColumnId, targetColumnId }: any) => {
            if (moveTask) {
              moveTask(task.id, sourceColumnId, targetColumnId, task.position);
            } else {
              // fallback logic
              const sourceColumn = columns.find((c) => c.id === sourceColumnId);
              const taskExists = sourceColumn?.tasks.find(
                (t) => t.id === task.id
              );
              if (taskExists) {
                const updatedColumns = columns.map((c) => {
                  if (c.id === sourceColumnId)
                    return {
                      ...c,
                      tasks: c.tasks.filter((t) => t.id !== task.id),
                    };
                  return c;
                });
                const finalColumns = updatedColumns.map((c) => {
                  if (c.id === targetColumnId) {
                    const newTasks = [...c.tasks, task].sort(
                      (a, b) => a.position - b.position
                    );
                    return { ...c, tasks: newTasks };
                  }
                  return c;
                });
                useBoardStore.setState({ columns: finalColumns });
              }
            }
          }
        );

        socket.on("task:deleted", ({ taskId }: any) => {
          removeTask(taskId);
          toast.info("A task was deleted");
        });

        // -------------------------
        // COLUMN EVENTS
        // -------------------------
        socket.on("column:created", (column: Column) => {
          addColumn({ ...column, tasks: [] });
          toast.info(`New column: ${column.name}`);
        });

        socket.on("column:updated", (column: Column) => {
          updateColumn(column.id, column);
        });

        socket.on("column:deleted", (columnId: string) => {
          removeColumn(columnId);
          toast.info("A column was deleted");
        });

        // -------------------------
        // USER PRESENCE EVENTS
        // -------------------------
        socket.on("user:joined", (data: RealtimeEvent) => {
          toast.info(`${data.userEmail} joined the board`);
        });

        socket.on("user:left", (data: RealtimeEvent) => {
          console.log("User left:", data.userEmail);
        });

        socket.on("board:users", (data: { count: number; users: any[] }) => {
          console.log("Active users:", data.count);
        });

        socket.on(
          "user:typing",
          (data: { userId: string; taskId: string; isTyping: boolean }) => {
            console.log("Typing event:", data);
          }
        );
      } catch (error) {
        console.error("Failed to setup socket:", error);
        toast.error("Failed to connect to real-time updates");
      }
    };

    setupSocket();

    // Cleanup listeners on unmount or board change
    return () => {
      if (socketRef.current && boardIdRef.current) {
        socketRef.current.emit("board:leave", boardIdRef.current);
        [
          "task:created",
          "task:updated",
          "task:moved",
          "task:deleted",
          "column:created",
          "column:updated",
          "column:deleted",
          "user:joined",
          "user:left",
          "board:users",
          "user:typing",
        ].forEach((event) => socketRef.current.off(event));
        setIsConnected(false);
      }
    };
  }, [
    boardId,
    getToken,
    addTask,
    updateTask,
    removeTask,
    moveTask,
    addColumn,
    updateColumn,
    removeColumn,
    columns,
  ]);

  return {
    getSocket: () => socketRef.current,
    isConnected,
  };
}
