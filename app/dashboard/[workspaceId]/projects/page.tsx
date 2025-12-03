"use client";

import { useParams } from "next/navigation";
import { useProjects } from "@/hooks/use-projects";
import { ProjectCard } from "@/app/components/project/project-card";
import { CreateProjectDialog } from "@/app/components/project/create-project-dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Loader2 } from "lucide-react";
import { Project } from "@/types/project";

interface ProjectGridProps {
  projectList: Project[];
  emptyMessage: string;
  workspaceId: string;
}

// Move component outside to avoid "Cannot create components during render" error
function ProjectGrid({ projectList, emptyMessage,  workspaceId }: ProjectGridProps) {
  return (
    <>
      {projectList.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p>{emptyMessage}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {projectList.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              workspaceId={workspaceId}
            />
          ))}
        </div>
      )}
    </>
  );
}

export default function ProjectsPage() {
  const params = useParams();
  const workspaceId = params.workspaceId as string;
  const { projects, loading, error } = useProjects(workspaceId);

  const activeProjects = projects.filter((p) => p.status === "active");
  const archivedProjects = projects.filter((p) => p.status === "archived");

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
      <div className="border-b">
        <div className="container mx-auto px-4 py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Projects</h1>
              <p className="text-sm sm:text-base text-muted-foreground mt-1">
                Manage and organize your team&apos;s projects
              </p>
            </div>
            <div className="flex items-center gap-2">
              {/* <div className="hidden sm:flex items-center border rounded-lg p-1">
                <Button
                  variant={view === "grid" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setView("grid")}
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
                <Button
                  variant={view === "list" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setView("list")}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div> */}
              <CreateProjectDialog workspaceId={workspaceId}>
                <Button size="sm" className="sm:size-lg flex-1 sm:flex-initial">
                  <Plus className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                  <span className="hidden xs:inline">New Project</span>
                  <span className="xs:hidden">New</span>
                </Button>
              </CreateProjectDialog>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6 sm:py-8">
        {projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 sm:py-20 text-center px-4">
            <div className="rounded-full bg-muted p-4 sm:p-6 mb-4">
              <Plus className="h-8 w-8 sm:h-12 sm:w-12 text-muted-foreground" />
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold mb-2">
              No projects yet
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mb-6 max-w-sm">
              Get started by creating your first project to organize your tasks
              and collaborate with your team.
            </p>
            <CreateProjectDialog workspaceId={workspaceId}>
              <Button size="lg">
                <Plus className="h-5 w-5 mr-2" />
                Create Your First Project
              </Button>
            </CreateProjectDialog>
          </div>
        ) : (
          <>
            {/* Mobile view with tabs */}
            <div className="sm:hidden">
              <Tabs defaultValue="active" className="space-y-4">
                <TabsList className="w-full grid grid-cols-2">
                  <TabsTrigger value="active">Active</TabsTrigger>
                  <TabsTrigger value="archived">Archived</TabsTrigger>
                </TabsList>

                <TabsContent value="active" className="space-y-4">
                  <ProjectGrid 
                    projectList={activeProjects} 
                    emptyMessage="No active projects"
                    workspaceId={workspaceId}
                  />
                </TabsContent>

                <TabsContent value="archived" className="space-y-4">
                  <ProjectGrid 
                    projectList={archivedProjects} 
                    emptyMessage="No archived projects"
                    workspaceId={workspaceId}
                  />
                </TabsContent>
              </Tabs>
            </div>

            {/* Desktop view - stacked, no tabs */}
            <div className="hidden sm:block space-y-8">
              <div>
                <h2 className="text-xl font-semibold mb-4">
                  Active Projects ({activeProjects.length})
                </h2>
                <ProjectGrid 
                  projectList={activeProjects} 
                  emptyMessage="No active projects"
                  workspaceId={workspaceId}
                />
              </div>

              <div>
                <h2 className="text-xl font-semibold mb-4">
                  Archived Projects ({archivedProjects.length})
                </h2>
                <ProjectGrid 
                  projectList={archivedProjects} 
                  emptyMessage="No archived projects"
                  workspaceId={workspaceId}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
