/* eslint-disable @typescript-eslint/no-explicit-any */
export interface User {
  id: string;
  clerkId: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  createdAt?: Date;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  plan: string;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
  owner?: User;
  members?: WorkspaceMember[];
  projects?: any[];
  _count?: {
    projects: number;
    members: number;
  };
}

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
  joinedAt: Date;
  user?: User;
  workspace?: Workspace;
}

export interface WorkspaceInvite {
  id: string;
  workspaceId: string;
  email: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
  token: string;
  expiresAt: Date;
  createdAt: Date;
  workspace?: {
    id: string;
    name: string;
    description: string | null;
    logoUrl: string | null;
    owner: {
      name: string | null;
      avatarUrl: string | null;
    };
    _count: {
      members: number;
      projects: number;
    };
  };
}

export interface CreateWorkspaceDto {
  name: string;
  description?: string;
}

export interface UpdateWorkspaceDto {
  name?: string;
  description?: string;
  logoUrl?: string;
}

export interface CreateInviteDto {
  workspaceId: string;
  email: string;
  role?: 'admin' | 'member' | 'viewer';
}