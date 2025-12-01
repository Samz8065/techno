/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect } from 'react';
import { useApi } from '@/lib/api-client';
import { useProjectStore } from '@/store/use-project-store';
import { Project, CreateProjectDto, UpdateProjectDto } from '@/types/project';
import { toast } from 'sonner';

/**
 * Hook to fetch and manage projects in a workspace
 */
export function useProjects(workspaceId: string | null) {
  const api = useApi();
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
    if (!workspaceId) return;

    try {
      setLoading(true);
      setError(null);
      const data = await api.get<Project[]>(`/api/workspaces/${workspaceId}/projects`);
      setProjects(data);
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to fetch projects';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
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
      return project;
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to create project';
      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Update project
  const updateProjectData = async (id: string, data: UpdateProjectDto) => {
    try {
      setLoading(true);
      const project = await api.patch<Project>(`/api/projects/${id}`, data);
      updateProject(id, project);
      toast.success('Project updated successfully');
      return project;
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to update project';
      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Delete project
  const deleteProject = async (id: string) => {
    try {
      setLoading(true);
      await api.delete(`/api/projects/${id}`);
      removeProject(id);
      toast.success('Project deleted successfully');
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to delete project';
      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Archive project
  const archiveProject = async (id: string) => {
    try {
      setLoading(true);
      await api.post(`/api/projects/${id}/archive`);
      updateProject(id, { status: 'archived' });
      toast.success('Project archived successfully');
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to archive project';
      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Restore project
  const restoreProject = async (id: string) => {
    try {
      setLoading(true);
      await api.post(`/api/projects/${id}/restore`);
      updateProject(id, { status: 'active' });
      toast.success('Project restored successfully');
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to restore project';
      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Auto-fetch on workspace change
  useEffect(() => {
    if (workspaceId) {
      fetchProjects();
    }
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
      return project;
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to fetch project';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
  }, [id]);

  return {
    project: currentProject,
    fetchProject,
  };
}