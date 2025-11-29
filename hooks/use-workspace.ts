/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect } from 'react';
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

/**
 * Hook to fetch and manage workspaces
 */
export function useWorkspaces(options: { skipFetch?: boolean } = {}) {
  const api = useApi();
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
    try {
      setLoading(true);
      setError(null);
      const data = await api.get<Workspace[]>('/api/workspaces');
      setWorkspaces(data);
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to fetch workspaces';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // Create workspace
  const createWorkspace = async (data: CreateWorkspaceDto) => {
    try {
      setLoading(true);
      const workspace = await api.post<Workspace>('/api/workspaces', data);
      addWorkspace(workspace);
      toast.success('Workspace created successfully');
      return workspace;
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to create workspace';
      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Update workspace
  const updateWorkspaceData = async (id: string, data: UpdateWorkspaceDto) => {
    try {
      setLoading(true);
      const workspace = await api.patch<Workspace>(`/api/workspaces/${id}`, data);
      updateWorkspace(id, workspace);
      toast.success('Workspace updated successfully');
      return workspace;
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to update workspace';
      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Delete workspace
  const deleteWorkspace = async (id: string) => {
    try {
      setLoading(true);
      await api.delete(`/api/workspaces/${id}`);
      removeWorkspace(id);
      toast.success('Workspace deleted successfully');
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to delete workspace';
      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Auto-fetch on mount
  useEffect(() => {
    if (!options.skipFetch) {
      fetchWorkspaces();
    }
  }, [options.skipFetch]);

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

/**
 * Hook to fetch single workspace
 */
export function useWorkspace(id: string | null) {
  const api = useApi();
  const { currentWorkspace, setCurrentWorkspace, setLoading, setError } = useWorkspaceStore();

  const fetchWorkspace = async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError(null);
      const workspace = await api.get<Workspace>(`/api/workspaces/${id}`);
      setCurrentWorkspace(workspace);
      return workspace;
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to fetch workspace';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspace();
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
  const { members, setMembers, addMember, removeMember, updateMemberRole, setLoading } = useWorkspaceStore();

  const fetchMembers = async () => {
    if (!workspaceId) return;

    try {
      setLoading(true);
      const data = await api.get<WorkspaceMember[]>(`/api/workspaces/${workspaceId}/members`);
      setMembers(data);
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to fetch members';
      toast.error(message);
    } finally {
      setLoading(false);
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
      return member;
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to add member';
      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const removeMemberById = async (memberId: string) => {
    if (!workspaceId) return;

    try {
      setLoading(true);
      await api.delete(`/api/workspaces/${workspaceId}/members/${memberId}`);
      removeMember(memberId);
      toast.success('Member removed successfully');
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to remove member';
      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const updateRole = async (memberId: string, role: string) => {
    if (!workspaceId) return;

    try {
      setLoading(true);
      await api.patch(`/api/workspaces/${workspaceId}/members/${memberId}`, { role });
      updateMemberRole(memberId, role);
      toast.success('Role updated successfully');
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to update role';
      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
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