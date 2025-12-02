/* eslint-disable @typescript-eslint/no-explicit-any */
import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { Board, Column, Task } from "@/types/board";

interface BoardState {
  // State
  currentBoard: Board | null;
  columns: Column[];
  isLoading: boolean;
  error: string | null;

  // Actions
  setBoard: (board: Board) => void;
  setColumns: (columns: Column[]) => void;

  // Column operations
  addColumn: (column: Column) => void;
  updateColumn: (columnId: string, updates: Partial<Column>) => void;
  removeColumn: (columnId: string) => void;

  // Task operations
  addTask: (task: Task) => void;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  removeTask: (taskId: string) => void;
  moveTask: (
    taskId: string,
    sourceColumnId: string,
    targetColumnId: string,
    newPosition: number
  ) => void;

  // Optimistic updates
  optimisticMoveTask: (
    taskId: string,
    targetColumnId: string,
    newPosition: number
  ) => void;
  revertOptimisticUpdate: () => void;

  // Utility
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  currentBoard: null,
  columns: [],
  isLoading: false,
  error: null,
};

export const useBoardStore = create<BoardState>()(
  devtools(
    (set, get) => ({
      ...initialState,

      setBoard: (board) =>
        set({
          currentBoard: board,
          columns: board.columns ?? [],
        }),

      setColumns: (columns) => set({ columns }),

      addColumn: (column) =>
        set((state) => ({
          columns: [...state.columns, column].sort(
            (a, b) => a.position - b.position
          ),
        })),

      updateColumn: (columnId, updates) =>
        set((state) => ({
          columns: state.columns.map((col) =>
            col.id === columnId ? { ...col, ...updates } : col
          ),
        })),

      removeColumn: (columnId) =>
        set((state) => ({
          columns: state.columns.filter((col) => col.id !== columnId),
        })),

      addTask: (task) =>
        set((state) => ({
          columns: state.columns.map((col) =>
            col.id === task.columnId
              ? {
                  ...col,
                  tasks: [...col.tasks, task].sort(
                    (a, b) => a.position - b.position
                  ),
                }
              : col
          ),
        })),

      updateTask: (taskId, updates) =>
        set((state) => ({
          columns: state.columns.map((col) => ({
            ...col,
            tasks: col.tasks.map((task) =>
              task.id === taskId ? { ...task, ...updates } : task
            ),
          })),
        })),

      removeTask: (taskId) =>
        set((state) => ({
          columns: state.columns.map((col) => ({
            ...col,
            tasks: col.tasks.filter((task) => task.id !== taskId),
          })),
        })),

      moveTask: (taskId, sourceColumnId, targetColumnId, newPosition) =>
        set((state) => {
          let taskToMove: Task | null = null;

          // Remove task from source column
          const columnsAfterRemove = state.columns.map((col) => {
            if (col.id === sourceColumnId) {
              const task = col.tasks.find((t) => t.id === taskId);
              if (task) taskToMove = task;
              return {
                ...col,
                tasks: col.tasks.filter((t) => t.id !== taskId),
              };
            }
            return col;
          });

          if (!taskToMove) return state;

          // Add task to target column
          const columnsAfterAdd = columnsAfterRemove.map((col) => {
            if (col.id === targetColumnId) {
              const updatedTask = {
                ...taskToMove!,
                columnId: targetColumnId,
                position: newPosition,
              };
              const newTasks = [
                ...col.tasks.filter((t) => t.id !== taskId),
                updatedTask,
              ].sort((a, b) => a.position - b.position);

              return { ...col, tasks: newTasks };
            }
            return col;
          });

          return { columns: columnsAfterAdd };
        }),

      optimisticMoveTask: (taskId, targetColumnId, newPosition) => {
        const { columns } = get();
        // Store current state for potential rollback
        const previousState = JSON.parse(JSON.stringify(columns));

        let taskToMove: Task | null = null;
        let sourceColumnId = "";

        // Find and remove task
        const updatedColumns = columns.map((col) => {
          const task = col.tasks.find((t) => t.id === taskId);
          if (task) {
            taskToMove = task;
            sourceColumnId = col.id;
            return {
              ...col,
              tasks: col.tasks.filter((t) => t.id !== taskId),
            };
          }
          return col;
        });

        if (!taskToMove) return;

        // Add to target column
        const finalColumns = updatedColumns.map((col) => {
          if (col.id === targetColumnId) {
            const movedTask = {
              ...taskToMove!,
              columnId: targetColumnId,
              position: newPosition,
            };
            const tasks = [...col.tasks, movedTask].sort(
              (a, b) => a.position - b.position
            );
            return { ...col, tasks };
          }
          return col;
        });

        set({ columns: finalColumns });

        // Store previous state for rollback
        (window as any).__previousBoardState = previousState;
      },

      revertOptimisticUpdate: () => {
        const previousState = (window as any).__previousBoardState;
        if (previousState) {
          set({ columns: previousState });
          delete (window as any).__previousBoardState;
        }
      },

      setLoading: (loading) => set({ isLoading: loading }),

      setError: (error) => set({ error }),

      reset: () => set(initialState),
    }),
    { name: "board-store" }
  )
);
