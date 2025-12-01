/* eslint-disable @typescript-eslint/no-explicit-any */
import { User } from './workspace';

export interface Project {
  id: string;
  name: string;
  key: string;
  description: string | null;
  workspaceId: string;
  creatorId: string;
  status: 'active' | 'archived' | 'deleted';
  color: string | null;
  iconUrl: string | null;
  startDate: Date | null;
  endDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
  creator?: User;
  workspace?: {
    id: string;
    name: string;
    slug?: string;
  };
  boards?: any[];
  documents?: any[];
  _count?: {
    boards: number;
    documents: number;
    uploads: number;
  };
}

export interface CreateProjectDto {
  name: string;
  description?: string;
  key?: string;
  color?: string;
  iconUrl?: string;
  startDate?: string;
  endDate?: string;
}

export interface UpdateProjectDto {
  name?: string;
  description?: string;
  color?: string;
  iconUrl?: string;
  startDate?: string;
  endDate?: string;
  status?: 'active' | 'archived' | 'deleted';
}