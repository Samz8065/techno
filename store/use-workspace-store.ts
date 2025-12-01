/* eslint-disable @typescript-eslint/no-explicit-any */
import { create } from "zustand";
import { Workspace, WorkspaceMember } from "@/types/workspace";

interface WorkspaceStore {
  // State
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  members: WorkspaceMember[];
  loading: boolean;
  error: string | null;

  // Actions

  setWorkspaces: (workspaces: Workspace[]) => void;
  addWorkspace: (workspace: Workspace) => void;
  updateWorkspace: (id: string, updates: Partial<Workspace>) => void;
  removeWorkspace: (id: string) => void;
  setCurrentWorkspace: (workspace: Workspace | null) => void;
  setMembers: (members: WorkspaceMember[]) => void;
  addMember: (member: WorkspaceMember) => void;
  removeMember: (memberId: string) => void;
  updateMemberRole: (memberId: string, role: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
  fetchWorkspace: (id: string) => Promise<void>;
}

const initialState = {
  workspaces: [],
  currentWorkspace: null,
  members: [],
  loading: false,
  error: null,
};

export const useWorkspaceStore = create<WorkspaceStore>((set) => ({
  ...initialState,

  setWorkspaces: (workspaces) => set({ workspaces }),

  addWorkspace: (workspace) =>
    set((state) => ({
      workspaces: [workspace, ...state.workspaces],
    })),

  updateWorkspace: (id, updates) =>
    set((state) => ({
      workspaces: state.workspaces.map((w) =>
        w.id === id ? { ...w, ...updates } : w
      ),
      currentWorkspace:
        state.currentWorkspace?.id === id
          ? { ...state.currentWorkspace, ...updates }
          : state.currentWorkspace,
    })),

  removeWorkspace: (id) =>
    set((state) => ({
      workspaces: state.workspaces.filter((w) => w.id !== id),
      currentWorkspace:
        state.currentWorkspace?.id === id ? null : state.currentWorkspace,
    })),

  setCurrentWorkspace: (workspace) => set({ currentWorkspace: workspace }),

  setMembers: (members) => set({ members }),

  addMember: (member) =>
    set((state) => ({
      members: [...state.members, member],
    })),

  removeMember: (memberId) =>
    set((state) => ({
      members: state.members.filter((m) => m.id !== memberId),
    })),

  updateMemberRole: (memberId, role) =>
    set((state) => ({
      members: state.members.map((m) =>
        m.id === memberId ? { ...m, role: role as any } : m
      ),
    })),

  setLoading: (loading) => set({ loading }),

  setError: (error) => set({ error }),

  reset: () => set(initialState),

  fetchWorkspace: async (id) => {
    try {
      set({ loading: true, error: null });

      const res = await fetch(`/api/workspaces/${id}`);
      if (!res.ok) throw new Error("Failed to fetch workspace");

      const workspace = await res.json();

      set({
        currentWorkspace: workspace,
        loading: false,
      });
    } catch (err: any) {
      set({
        error: err.message || "Something went wrong",
        loading: false,
      });
    }
  },
}));
