/* eslint-disable @typescript-eslint/no-explicit-any */
import { useBoardStore } from '@/store/use-board-store';
import { boardApi } from '@/lib/board.api';
import { useSocketEmit } from '@/hooks/use-socket-emit';
import { useBoardApi } from '@/hooks/use-board-api';
import { toast } from 'sonner';
import type { CreateTaskInput, UpdateTaskInput, MoveTaskInput } from '@/types/board';

export function useTasks() {
  const { createTask: createTaskApi, updateTask: updateTaskApi, deleteTask: deleteTaskApi, moveTask: moveTaskApi } = useBoardApi();
  const {
    addTask,
    updateTask: updateTaskStore,
    removeTask,
    optimisticMoveTask,
    revertOptimisticUpdate,
    currentBoard,
    columns,
  } = useBoardStore();

  const { emitTaskCreated, emitTaskUpdated, emitTaskMoved, emitTaskDeleted } = useSocketEmit();

  const createTask = async (columnId: string, input: CreateTaskInput) => {
    try {
      const task = await createTaskApi(columnId, input);
      addTask(task);
      toast.success('Task created successfully');

      // Emit socket event if a board is selected
      if (currentBoard?.id) {
        emitTaskCreated(currentBoard.id, task);
      }

      return task;
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to create task';
      toast.error(message);
      throw err;
    }
  };

  const updateTask = async (taskId: string, input: UpdateTaskInput) => {
    try {
      const task = await updateTaskApi(taskId, input);
      updateTaskStore(taskId, task);
      toast.success('Task updated successfully');

      if (currentBoard?.id) {
        emitTaskUpdated(currentBoard.id, task);
      }

      return task;
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to update task';
      toast.error(message);
      throw err;
    }
  };

  const deleteTask = async (taskId: string) => {
    try {
      // Find which column the task belongs to
      let columnId = '';
      for (const column of columns) {
        if (column.tasks.find(t => t.id === taskId)) {
          columnId = column.id;
          break;
        }
      }

      await deleteTaskApi(taskId);
      removeTask(taskId);
      toast.success('Task deleted successfully');

      if (currentBoard?.id && columnId) {
        emitTaskDeleted(currentBoard.id, taskId, columnId);
      }
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to delete task';
      toast.error(message);
      throw err;
    }
  };

  const moveTask = async (taskId: string, input: MoveTaskInput) => {
    // Find source column
    let sourceColumnId = '';
    for (const column of columns) {
      if (column.tasks.find(t => t.id === taskId)) {
        sourceColumnId = column.id;
        break;
      }
    }

    // Optimistic update
    optimisticMoveTask(taskId, input.targetColumnId, input.newPosition);

    try {
      const task = await moveTaskApi(taskId, input);

      // Emit socket event
      if (currentBoard?.id) {
        emitTaskMoved(currentBoard.id, task, sourceColumnId, input.targetColumnId);
      }
    } catch (err: any) {
      revertOptimisticUpdate();
      const message = err.response?.data?.message || 'Failed to move task';
      toast.error(message);
      throw err;
    }
  };

  return {
    createTask,
    updateTask,
    deleteTask,
    moveTask,
  };
}
