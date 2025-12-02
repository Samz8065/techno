import axios from 'axios';
import type { Board, Task, Column, CreateTaskInput, UpdateTaskInput, MoveTaskInput, CreateColumnInput, UpdateColumnInput } from '@/types/board';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  // Clerk will handle auth via cookies
  return config;
});

export const boardApi = {
  // ==================== BOARDS ====================
  
  async getBoards(projectId: string): Promise<Board[]> {
    const { data } = await api.get(`/api/projects/${projectId}/boards`);
    return data.data;
  },

  async getBoard(boardId: string): Promise<Board> {
    const { data } = await api.get(`/api/boards/${boardId}`);
    return data.data;
  },

  async createBoard(projectId: string, input: { name: string; description?: string; type?: string }): Promise<Board> {
    const { data } = await api.post(`/api/projects/${projectId}/boards`, input);
    return data.data;
  },

  async updateBoard(boardId: string, input: { name?: string; description?: string; type?: string }): Promise<Board> {
    const { data } = await api.patch(`/api/boards/${boardId}`, input);
    return data.data;
  },

  async deleteBoard(boardId: string): Promise<void> {
    await api.delete(`/api/boards/${boardId}`);
  },

  // ==================== TASKS ====================
  
  async createTask(columnId: string, input: CreateTaskInput): Promise<Task> {
    const { data } = await api.post(`/api/tasks/columns/${columnId}/tasks`, input);
    return data.data;
  },

  async getTask(taskId: string): Promise<Task> {
    const { data } = await api.get(`/api/tasks/${taskId}`);
    return data.data;
  },

  async updateTask(taskId: string, input: UpdateTaskInput): Promise<Task> {
    const { data } = await api.patch(`/api/tasks/${taskId}`, input);
    return data.data;
  },

  async deleteTask(taskId: string): Promise<void> {
    await api.delete(`/api/tasks/${taskId}`);
  },

  async moveTask(taskId: string, input: MoveTaskInput): Promise<Task> {
    const { data } = await api.post(`/api/tasks/${taskId}/move`, input);
    return data.data;
  },

  // ==================== COLUMNS ====================
  
  async createColumn(input: CreateColumnInput): Promise<Column> {
    const { data } = await api.post('/api/tasks/columns', input);
    return data.data;
  },

  async updateColumn(columnId: string, input: UpdateColumnInput): Promise<Column> {
    const { data } = await api.patch(`/api/tasks/columns/${columnId}`, input);
    return data.data;
  },

  async deleteColumn(columnId: string): Promise<void> {
    await api.delete(`/api/tasks/columns/${columnId}`);
  },
};
