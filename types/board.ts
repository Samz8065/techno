export type BoardType = 'kanban' | 'list' | 'calendar' | 'timeline';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'blocked';

export interface User {
  id: string;
  name: string | null;
  email: string;
  avatarUrl: string | null;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  columnId: string;
  assigneeId: string | null;
  creatorId: string;
  priority: TaskPriority;
  status: TaskStatus;
  position: number;
  dueDate: string | null;
  startDate: string | null;
  estimate: number | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  assignee?: User | null;
  creator?: User;
  _count?: {
    comments: number;
  };
}

export interface Column {
  id: string;
  name: string;
  boardId: string;
  position: number;
  color: string | null;
  limit: number | null;
  createdAt: string;
  updatedAt: string;
  tasks: Task[];
  _count?: {
    tasks: number;
  };
}

export interface Board {
  id: string;
  name: string;
  description: string | null;
  projectId: string;
  type: BoardType;
  position: number;
  createdAt: string;
  updatedAt: string;
  columns?: Column[];
  project?: {
    id: string;
    name: string;
    workspaceId: string;
  };
  _count?: {
    columns: number;
  };
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  assigneeId?: string;
  priority?: TaskPriority;
  dueDate?: string;
  startDate?: string;
  estimate?: number;
  tags?: string[];
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  assigneeId?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  dueDate?: string | null;
  startDate?: string | null;
  estimate?: number;
  tags?: string[];
}

export interface MoveTaskInput {
  targetColumnId: string;
  newPosition: number;
}

export interface CreateColumnInput {
  boardId: string;
  name: string;
  color?: string;
  limit?: number;
}

export interface UpdateColumnInput {
  name?: string;
  color?: string;
  limit?: number;
}