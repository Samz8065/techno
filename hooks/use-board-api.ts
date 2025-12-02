import { useApi } from "@/lib/api-client";
import type { Board, Task, Column, CreateTaskInput, UpdateTaskInput, MoveTaskInput, CreateColumnInput, UpdateColumnInput } from "@/types/board";

export function useBoardApi() {
  const api = useApi();

  return {
    // ==================== BOARDS ====================
    
    getBoards: (projectId: string) => 
      api.get<Board[]>(`/api/projects/${projectId}/boards`),

    getBoard: (boardId: string) => 
      api.get<Board>(`/api/boards/${boardId}`),

    createBoard: (projectId: string, input: { name: string; description?: string; type?: string }) => 
      api.post<Board>(`/api/projects/${projectId}/boards`, input),

    updateBoard: (boardId: string, input: { name?: string; description?: string; type?: string }) => 
      api.patch<Board>(`/api/boards/${boardId}`, input),

    deleteBoard: (boardId: string) => 
      api.delete<void>(`/api/boards/${boardId}`),

    // ==================== TASKS ====================
    
    createTask: (columnId: string, input: CreateTaskInput) => 
      api.post<Task>(`/api/tasks/columns/${columnId}/tasks`, input),

    getTask: (taskId: string) => 
      api.get<Task>(`/api/tasks/${taskId}`),

    updateTask: (taskId: string, input: UpdateTaskInput) => 
      api.patch<Task>(`/api/tasks/${taskId}`, input),

    deleteTask: (taskId: string) => 
      api.delete<void>(`/api/tasks/${taskId}`),

    moveTask: (taskId: string, input: MoveTaskInput) => 
      api.post<Task>(`/api/tasks/${taskId}/move`, input),

    // ==================== COLUMNS ====================
    
    createColumn: (input: CreateColumnInput) => 
      api.post<Column>('/api/tasks/columns', input),

    updateColumn: (columnId: string, input: UpdateColumnInput) => 
      api.patch<Column>(`/api/tasks/columns/${columnId}`, input),

    deleteColumn: (columnId: string) => 
      api.delete<void>(`/api/tasks/columns/${columnId}`),
  };
}
