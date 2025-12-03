/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { initializeSocket, getSocket } from "@/lib/socket-client";
import { useBoardStore } from "@/store/use-board-store";
import { toast } from "sonner";
import type { Task, Column } from "@/types/board";

export function useRealtimeBoard(boardId: string | null) {
  const { getToken } = useAuth();
  const socketRef = useRef<any>(null);
  const boardIdRef = useRef<string | null>(null);

  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    let mounted = true;

    // If no board, just cleanup and exit
    if (!boardId) {
      return () => {
        mounted = false;
        setIsConnected(false);

        if (socketRef.current && boardIdRef.current) {
          socketRef.current.emit("board:leave", boardIdRef.current);
          socketRef.current.removeAllListeners?.();
        }
      };
    }

    const setupSocket = async () => {
      try {
        const token = await getToken({ template: "socket" });
        if (!token || !mounted) return;

        let socket = getSocket();
        if (!socket || !socket.connected) {
          socket = initializeSocket({
            url: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000",
            token,
          });
        }

        socketRef.current = socket;

        // Connection handlers
        socket.on("connect", () => mounted && setIsConnected(true));
        socket.on("disconnect", () => mounted && setIsConnected(false));
        socket.on("connect_error", () => mounted && setIsConnected(false));

        // If already connected instantly
        if (socket.connected) setIsConnected(true);

        // Clear duplicates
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
        ].forEach((evt) => socket.off(evt));

        // Join board
        socket.emit("board:join", boardId);
        boardIdRef.current = boardId;

        // Task events
        socket.on("task:created", (task: Task) => {
          useBoardStore.getState().addTask(task);
          toast.info(`New task: ${task.title}`, {
            description: `Created by ${task.creator?.name || "someone"}`,
          });
        });

        socket.on("task:updated", (task: Task) => {
          useBoardStore.getState().updateTask(task.id, task);
        });

        socket.on("task:moved", ({ task, sourceColumnId, targetColumnId }: any) => {
          const { moveTask, columns } = useBoardStore.getState();
          if (moveTask) {
            moveTask(task.id, sourceColumnId, targetColumnId, task.position);
          } else {
            const updatedColumns = columns.map((col) =>
              col.id === sourceColumnId
                ? { ...col, tasks: col.tasks.filter((t) => t.id !== task.id) }
                : col
            );

            const finalColumns = updatedColumns.map((col) =>
              col.id === targetColumnId
                ? {
                    ...col,
                    tasks: [...col.tasks, task].sort((a, b) => a.position - b.position),
                  }
                : col
            );

            useBoardStore.setState({ columns: finalColumns });
          }
        });

        socket.on("task:deleted", ({ taskId }: any) => {
          useBoardStore.getState().removeTask(taskId);
          toast.info("A task was deleted");
        });

        // Column events
        socket.on("column:created", (column: Column) => {
          useBoardStore.getState().addColumn({ ...column, tasks: [] });
          toast.info(`New column: ${column.name}`);
        });

        socket.on("column:updated", (column: Column) => {
          useBoardStore.getState().updateColumn(column.id, column);
        });

        socket.on("column:deleted", (columnId: string) => {
          useBoardStore.getState().removeColumn(columnId);
          toast.info("A column was deleted");
        });

        // Presence
        socket.on("user:joined", (data: any) => {
          toast.info(`${data.email} joined the board`);
        });

      } catch (error) {
        if (!mounted) return;
        console.error("Socket setup failed:", error);
        setIsConnected(false);
        toast.error("Failed to connect to real-time updates.");
      }
    };

    setupSocket();

    return () => {
      mounted = false;
      setIsConnected(false);

      if (socketRef.current && boardIdRef.current) {
        socketRef.current.emit("board:leave", boardIdRef.current);
        socketRef.current.removeAllListeners?.();
      }
    };
  }, [boardId, getToken]);

  return {
    getSocket: () => socketRef.current,
    isConnected,
  };
}
