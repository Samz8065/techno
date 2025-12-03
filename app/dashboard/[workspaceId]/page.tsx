/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useParams } from "next/navigation";
import { useWorkspace } from "@/hooks/use-workspace";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Users,
  FolderKanban,
  Settings,
  Plus,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { CreateProjectDialog } from "@/app/components/project/create-project-dialog";

export default function WorkspaceDetailPage() {
  const params = useParams();
  const workspaceId = params.workspaceId as string;
  const { workspace } = useWorkspace(workspaceId);

  if (!workspace) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b">
        <div className="container mx-auto px-4 py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <Avatar className="h-12 w-12 sm:h-16 sm:w-16 flex-shrink-0">
                <AvatarImage src={workspace.logoUrl || undefined} />
                <AvatarFallback className="bg-primary text-primary-foreground text-lg sm:text-xl">
                  {getInitials(workspace.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold truncate">{workspace.name}</h1>
                <p className="text-sm sm:text-base text-muted-foreground line-clamp-1">{workspace.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:flex-shrink-0">
              <Link href={`/dashboard/${workspaceId}/projects`} className="flex-1 sm:flex-initial">
                <Button variant="outline" size="sm" className="w-full sm:w-auto">
                  <FolderKanban className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">View All Projects</span>
                  <span className="sm:hidden">Projects</span>
                </Button>
              </Link>
              <Link href={`/dashboard/${workspaceId}/settings`} className="flex-1 sm:flex-initial">
                <Button variant="outline" size="sm" className="w-full sm:w-auto">
                  <Settings className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">Settings</span>
                  <span className="sm:hidden">Settings</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6 sm:py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Members
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {workspace._count?.members || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Active collaborators
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Projects</CardTitle>
              <FolderKanban className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {workspace._count?.projects || 0}
              </div>
              <p className="text-xs text-muted-foreground">Active projects</p>
            </CardContent>
          </Card>

          <Card className="sm:col-span-2 lg:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Plan</CardTitle>
              <Badge variant="secondary">{workspace.plan}</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold capitalize">
                {workspace.plan}
              </div>
              <p className="text-xs text-muted-foreground">
                Current subscription
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <CardTitle>Recent Projects</CardTitle>
                  <CardDescription>
                    Your most recently updated projects
                  </CardDescription>
                </div>
                <CreateProjectDialog workspaceId={workspaceId}>
                  <Button size="sm" className="w-full sm:w-auto">
                    <Plus className="h-4 w-4 mr-2" />
                    New Project
                  </Button>
                </CreateProjectDialog>
              </div>
            </CardHeader>
            <CardContent>
              {workspace.projects && workspace.projects.length > 0 ? (
                <div className="space-y-3">
                  {workspace.projects.slice(0, 5).map((project: any) => (
                    <Link
                      href={`/dashboard/${workspaceId}/projects/${project.id}`}
                      key={project.id}
                      className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-8 h-8 sm:w-10 sm:h-10 rounded-md flex items-center justify-center text-white font-semibold text-sm flex-shrink-0"
                          style={{
                            backgroundColor: project.color || "#3b82f6",
                          }}
                        >
                          {project.key}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{project.name}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {project.key} • {project.status}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FolderKanban className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No projects yet</p>
                  <p className="text-sm">
                    Create your first project to get started
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <CardTitle>Team Members</CardTitle>
                  <CardDescription>People in this workspace</CardDescription>
                </div>
                <Link href={`/dashboard/${workspaceId}/settings?tab=members`}>
                  <Button size="sm" variant="outline" className="w-full sm:w-auto">
                    <UserPlus className="h-4 w-4 mr-2" />
                    Invite
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {workspace.members && workspace.members.length > 0 ? (
                <div className="space-y-3">
                  {workspace.members.slice(0, 5).map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-3 rounded-lg border gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <Avatar className="h-8 w-8 sm:h-9 sm:w-9 flex-shrink-0">
                          <AvatarImage
                            src={member.user?.avatarUrl || undefined}
                          />
                          <AvatarFallback>
                            {getInitials(
                              member.user?.name || member.user?.email || "U"
                            )}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-sm truncate">
                            {member.user?.name || "Unknown"}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {member.user?.email}
                          </p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-xs flex-shrink-0">
                        {member.role}
                      </Badge>
                    </div>
                  ))}
                  {workspace.members.length > 5 && (
                    <Link
                      href={`/dashboard/${workspaceId}/settings?tab=members`}
                    >
                      <Button variant="ghost" size="sm" className="w-full">
                        View all {workspace.members.length} members
                      </Button>
                    </Link>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No members yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
