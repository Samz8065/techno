'use client';

import { useWorkspaces } from '@/hooks/use-workspace';
import { WorkspaceCard } from '../components/workspace/workspace-card';
import { CreateWorkspaceDialog } from '../components/workspace/create-workspace-dialog';
import { Button } from '@/components/ui/button';
import { Plus, Loader2 } from 'lucide-react';

export default function WorkspacesPage() {
  const { workspaces, loading, error } = useWorkspaces();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-destructive mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Workspaces</h1>
            <p className="text-muted-foreground mt-2">
              Select a workspace to get started or create a new one
            </p>
          </div>
          <CreateWorkspaceDialog>
            <Button size="lg">
              <Plus className="h-5 w-5 mr-2" />
              New Workspace
            </Button>
          </CreateWorkspaceDialog>
        </div>

        {workspaces.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="rounded-full bg-muted p-6 mb-4">
              <Plus className="h-12 w-12 text-muted-foreground" />
            </div>
            <h2 className="text-2xl font-semibold mb-2">No workspaces yet</h2>
            <p className="text-muted-foreground mb-6 max-w-sm">
              Get started by creating your first workspace to organize your projects
              and collaborate with your team.
            </p>
            <CreateWorkspaceDialog>
              <Button size="lg">
                <Plus className="h-5 w-5 mr-2" />
                Create Your First Workspace
              </Button>
            </CreateWorkspaceDialog>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workspaces.map((workspace) => (
              <WorkspaceCard key={workspace.id} workspace={workspace} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}