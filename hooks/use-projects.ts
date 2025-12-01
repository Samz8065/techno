/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef } from 'react';
import { useApi } from '@/lib/api-client';
import { useProjectStore } from '@/store/use-project-store';
import { Project, CreateProjectDto, UpdateProjectDto } from '@/types/project';
import { toast } from 'sonner';

// Track which workspaces have been fetched at module level to prevent repeated fetches
const fetchedWorkspaces = new Set<string>();

/**
 * Hook to fetch and manage projects in a workspace
 */
export function useProjects(workspaceId: string | null) {
  const api = useApi();
  const isFetching = useRef(false);
  const {
    projects,
    loading,
    error,
    setProjects,
    addProject,
    updateProject,
    removeProject,
    setLoading,
    setError,
  } = useProjectStore();

  // Fetch all projects
  const fetchProjects = async () => {
    if (!workspaceId || isFetching.current || fetchedWorkspaces.has(workspaceId)) {
      return;
    }

    isFetching.current = true;
    try {
      setLoading(true);
      setError(null);
      const data = await api.get<Project[]>(`/api/workspaces/${workspaceId}/projects`);
      setProjects(data);
      fetchedWorkspaces.add(workspaceId);
      setLoading(false);
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to fetch projects';
      console.error('Failed to fetch projects:', error);
      setError(message);
      toast.error(message);
      setLoading(false);
    } finally {
      isFetching.current = false;
    }
  };

  // Create project
  const createProject = async (data: CreateProjectDto) => {
    if (!workspaceId) return;

    try {
      setLoading(true);
      const project = await api.post<Project>(
        `/api/workspaces/${workspaceId}/projects`,
        data
      );
      addProject(project);
      toast.success('Project created successfully');
      setLoading(false);
      return project;
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to create project';
      toast.error(message);
      setLoading(false);
      throw error;
    }
  };

  // Update project
  const updateProjectData = async (id: string, data: UpdateProjectDto) => {
    try {
      setLoading(true);
      const project = await api.patch<Project>(`/api/projects/${id}`, data);
      updateProject(id, project);
      toast.success('Project updated successfully');
      setLoading(false);
      return project;
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to update project';
      toast.error(message);
      setLoading(false);
      throw error;
    }
  };

  // Delete project
  const deleteProject = async (id: string) => {
    try {
      setLoading(true);
      await api.delete(`/api/projects/${id}`);
      removeProject(id);
      toast.success('Project deleted successfully');
      setLoading(false);
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to delete project';
      toast.error(message);
      setLoading(false);
      throw error;
    }
  };

  // Archive project
  const archiveProject = async (id: string) => {
    try {
      setLoading(true);
      await api.post(`/api/projects/${id}/archive`);
      updateProject(id, { status: 'archived' });
      toast.success('Project archived successfully');
      setLoading(false);
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to archive project';
      toast.error(message);
      setLoading(false);
      throw error;
    }
  };

  // Restore project
  const restoreProject = async (id: string) => {
    try {
      setLoading(true);
      await api.post(`/api/projects/${id}/restore`);
      updateProject(id, { status: 'active' });
      toast.success('Project restored successfully');
      setLoading(false);
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to restore project';
      toast.error(message);
      setLoading(false);
      throw error;
    }
  };

  // Fetch on workspace change
  useEffect(() => {
    fetchProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  return {
    projects,
    loading,
    error,
    fetchProjects,
    createProject,
    updateProject: updateProjectData,
    deleteProject,
    archiveProject,
    restoreProject,
  };
}

/**
 * Hook to fetch single project
 */
export function useProject(id: string | null) {
  const api = useApi();
  const { currentProject, setCurrentProject, setLoading, setError } = useProjectStore();

  const fetchProject = async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError(null);
      const project = await api.get<Project>(`/api/projects/${id}`);
      setCurrentProject(project);
      setLoading(false);
      return project;
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Failed to fetch project';
      console.error('Failed to fetch project:', error);
      setError(message);
      toast.error(message);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return {
    project: currentProject,
    fetchProject,
  };
}