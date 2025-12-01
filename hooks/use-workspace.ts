/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef } from 'react';
import { useApi } from '@/lib/api-client';
import { useWorkspaceStore } from '@/store/use-workspace-store';
import { 
  Workspace, 
  WorkspaceMember, 
  CreateWorkspaceDto, 
  UpdateWorkspaceDto,
  CreateInviteDto,
  WorkspaceInvite
} from '@/types/workspace';
import { toast } from 'sonner';

// Track which workspaces have been fetched at module level
const fetchedWorkspacesSet = new Set<string>();

/**
 * Hook to fetch and manage workspaces
 */
export function useWorkspaces(options: { skipFetch?: boolean } = {}) {
  const api = useApi();
  const isFetching = useRef(false);
  const {
    workspaces,
    loading,
    error,
    setWorkspaces,
    addWorkspace,
    updateWorkspace,
    removeWorkspace,
    setLoading,
    setError,
  } = useWorkspaceStore();

  // Fetch all workspaces
  const fetchWorkspaces = async () => {
    if (isFetching.current || fetchedWorkspacesSet.has('all') || options.skipFetch) {
      return;
    }

    isFetching.current = true;
    try {
      setLoading(true);
      setError(null);
      const data = await api.get<Workspace[]>('/api/workspaces');
      setWorkspaces(data);
      fetchedWorkspacesSet.add('all');
      setLoading(false);
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to fetch workspaces';
      console.error('Failed to fetch workspaces:', error);
      setError(message);
      toast.error(message);
      setLoading(false);
    } finally {
      isFetching.current = false;
    }
  };

  // Create workspace
  const createWorkspace = async (data: CreateWorkspaceDto) => {
    try {
      setLoading(true);
      const workspace = await api.post<Workspace>('/api/workspaces', data);
      addWorkspace(workspace);
      toast.success('Workspace created successfully');
      setLoading(false);
      return workspace;
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to create workspace';
      toast.error(message);
      setLoading(false);
      throw error;
    }
  };

  // Update workspace
  const updateWorkspaceData = async (id: string, data: UpdateWorkspaceDto) => {
    try {
      setLoading(true);
      const workspace = await api.patch<Workspace>(`/api/workspaces/${id}`, data);
      updateWorkspace(id, workspace);
      toast.success('Workspace updated successfully');
      setLoading(false);
      return workspace;
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to update workspace';
      toast.error(message);
      setLoading(false);
      throw error;
    }
  };

  // Delete workspace
  const deleteWorkspace = async (id: string) => {
    try {
      setLoading(true);
      await api.delete(`/api/workspaces/${id}`);
      removeWorkspace(id);
      toast.success('Workspace deleted successfully');
      setLoading(false);
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to delete workspace';
      toast.error(message);
      setLoading(false);
      throw error;
    }
  };

  // Auto-fetch on mount (only once)
  useEffect(() => {
    fetchWorkspaces();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    workspaces,
    loading,
    error,
    fetchWorkspaces,
    createWorkspace,
    updateWorkspace: updateWorkspaceData,
    deleteWorkspace,
  };
}

// Track fetched workspace IDs
const fetchedWorkspaceIds = new Set<string>();
const fetchedMemberWorkspaceIds = new Set<string>();

/**
 * Hook to fetch single workspace
 */
export function useWorkspace(id: string | null) {
  const api = useApi();
  const isFetching = useRef(false);
  const { currentWorkspace, setCurrentWorkspace, setLoading, setError } = useWorkspaceStore();

  const fetchWorkspace = async () => {
    if (!id || isFetching.current || fetchedWorkspaceIds.has(id)) {
      return;
    }

    isFetching.current = true;
    try {
      setLoading(true);
      setError(null);
      const workspace = await api.get<Workspace>(`/api/workspaces/${id}`);
      setCurrentWorkspace(workspace);
      fetchedWorkspaceIds.add(id);
      setLoading(false);
      return workspace;
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to fetch workspace';
      console.error('Failed to fetch workspace:', error);
      setError(message);
      toast.error(message);
      setLoading(false);
    } finally {
      isFetching.current = false;
    }
  };

  useEffect(() => {
    fetchWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return {
    workspace: currentWorkspace,
    fetchWorkspace,
  };
}

/**
 * Hook to manage workspace members
 */
export function useWorkspaceMembers(workspaceId: string | null) {
  const api = useApi();
  const isFetching = useRef(false);
  const { members, setMembers, addMember, removeMember, updateMemberRole, setLoading } = useWorkspaceStore();

  const fetchMembers = async () => {
    if (!workspaceId || isFetching.current || fetchedMemberWorkspaceIds.has(workspaceId)) {
      return;
    }

    isFetching.current = true;
    try {
      setLoading(true);
      const data = await api.get<WorkspaceMember[]>(`/api/workspaces/${workspaceId}/members`);
      setMembers(data);
      fetchedMemberWorkspaceIds.add(workspaceId);
      setLoading(false);
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to fetch members';
      console.error('Failed to fetch members:', error);
      toast.error(message);
      setLoading(false);
    } finally {
      isFetching.current = false;
    }
  };

  const addMemberByEmail = async (email: string, role: string = 'member') => {
    if (!workspaceId) return;

    try {
      setLoading(true);
      const member = await api.post<WorkspaceMember>(
        `/api/workspaces/${workspaceId}/members`,
        { email, role }
      );
      addMember(member);
      toast.success('Member added successfully');
      setLoading(false);
      return member;
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to add member';
      toast.error(message);
      setLoading(false);
      throw error;
    }
  };

  const removeMemberById = async (memberId: string) => {
    if (!workspaceId) return;

    try {
      setLoading(true);
      await api.delete(`/api/workspaces/${workspaceId}/members/${memberId}`);
      removeMember(memberId);
      toast.success('Member removed successfully');
      setLoading(false);
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to remove member';
      toast.error(message);
      setLoading(false);
      throw error;
    }
  };

  const updateRole = async (memberId: string, role: string) => {
    if (!workspaceId) return;

    try {
      setLoading(true);
      await api.patch(`/api/workspaces/${workspaceId}/members/${memberId}`, { role });
      updateMemberRole(memberId, role);
      toast.success('Role updated successfully');
      setLoading(false);
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to update role';
      toast.error(message);
      setLoading(false);
      throw error;
    }
  };

  useEffect(() => {
    fetchMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  return {
    members,
    fetchMembers,
    addMember: addMemberByEmail,
    removeMember: removeMemberById,
    updateRole,
  };
}

/**
 * Hook to manage workspace invites
 */
export function useWorkspaceInvites() {
  const api = useApi();

  const createInvite = async (data: CreateInviteDto) => {
    try {
      const invite = await api.post<WorkspaceInvite>('/api/invites', data);
      toast.success('Invite sent successfully');
      return invite;
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to send invite';
      toast.error(message);
      throw error;
    }
  };

  const getInvite = async (token: string) => {
    try {
      const invite = await api.get<WorkspaceInvite>(`/api/invites/${token}`);
      return invite;
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to get invite';
      toast.error(message);
      throw error;
    }
  };

  const acceptInvite = async (token: string) => {
    try {
      const result = await api.post(`/api/invites/${token}/accept`);
      toast.success('Successfully joined workspace');
      return result;
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to accept invite';
      toast.error(message);
      throw error;
    }
  };

  const revokeInvite = async (inviteId: string) => {
    try {
      await api.delete(`/api/invites/${inviteId}`);
      toast.success('Invite revoked successfully');
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to revoke invite';
      toast.error(message);
      throw error;
    }
  };

  return {
    createInvite,
    getInvite,
    acceptInvite,
    revokeInvite,
  };
}