/* eslint-disable @typescript-eslint/no-explicit-any */
import { getSocket } from '@/lib/socket-client';

/**
 * Hook to emit socket events after local operations
 */
export function useSocketEmit() {
  const emitTaskCreated = (boardId: string, task: any) => {
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('task:created', { boardId, task });
    }
  };

  const emitTaskUpdated = (boardId: string, task: any) => {
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('task:updated', { boardId, task });
    }
  };

  const emitTaskMoved = (boardId: string, task: any, sourceColumnId: string, targetColumnId: string) => {
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('task:moved', { boardId, task, sourceColumnId, targetColumnId });
    }
  };

  const emitTaskDeleted = (boardId: string, taskId: string, columnId: string) => {
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('task:deleted', { boardId, taskId, columnId });
    }
  };

  const emitColumnCreated = (boardId: string, column: any) => {
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('column:created', { boardId, column });
    }
  };

  const emitColumnUpdated = (boardId: string, column: any) => {
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('column:updated', { boardId, column });
    }
  };

  const emitColumnDeleted = (boardId: string, columnId: string) => {
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('column:deleted', { boardId, columnId });
    }
  };

  const emitUserTyping = (boardId: string, taskId: string, isTyping: boolean) => {
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('user:typing', { boardId, taskId, isTyping });
    }
  };

  return {
    emitTaskCreated,
    emitTaskUpdated,
    emitTaskMoved,
    emitTaskDeleted,
    emitColumnCreated,
    emitColumnUpdated,
    emitColumnDeleted,
    emitUserTyping,
  };
}

