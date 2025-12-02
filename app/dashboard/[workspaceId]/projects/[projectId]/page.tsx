/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useProject } from '@/hooks/use-projects';
import { Button } from '@/components/ui/button';
import { CreateBoardDialog } from '@/app/components/board/create-board-dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Loader2, 
  Settings, 
  Plus,
  LayoutDashboard,
  FileText,
  Archive,
  Calendar
} from 'lucide-react';
import { format } from 'date-fns';

export default function ProjectDetailPage() {
  const params = useParams();
  const projectId = params.projectId as string;
  const workspaceId = params.workspaceId as string;
  const { project } = useProject(projectId);

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const isArchived = project.status === 'archived';

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center text-white font-bold text-2xl"
                style={{ backgroundColor: project.color || '#3b82f6' }}
              >
                {project.key}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-3xl font-bold">{project.name}</h1>
                  {isArchived && (
                    <Badge variant="secondary">
                      <Archive className="h-3 w-3 mr-1" />
                      Archived
                    </Badge>
                  )}
                </div>
                <p className="text-muted-foreground">{project.description}</p>
                <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                  <span>Created by {project.creator?.name}</span>
                  {(project.startDate || project.endDate) && (
                    <>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {project.startDate && (
                          <span>{format(new Date(project.startDate), 'MMM d, yyyy')}</span>
                        )}
                        {project.startDate && project.endDate && <span>→</span>}
                        {project.endDate && (
                          <span>{format(new Date(project.endDate), 'MMM d, yyyy')}</span>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href={`/dashboard/${workspaceId}/projects/${projectId}/settings`}>
                <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-2" />
                  Settings
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Boards</CardTitle>
              <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{project._count?.boards || 0}</div>
              <p className="text-xs text-muted-foreground">
                Active boards
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Documents</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{project._count?.documents || 0}</div>
              <p className="text-xs text-muted-foreground">
                Total documents
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Files</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{project._count?.uploads || 0}</div>
              <p className="text-xs text-muted-foreground">
                Uploaded files
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Boards</CardTitle>
                  <CardDescription>Kanban boards and task lists</CardDescription>
                </div>
                <CreateBoardDialog projectId={projectId} workspaceId={workspaceId}>
                  <Button size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    New Board
                  </Button>
                </CreateBoardDialog>
              </div>
            </CardHeader>
            <CardContent>
              {project.boards && project.boards.length > 0 ? (
                <div className="space-y-3">
                  {project.boards.map((board: any) => (
                    <Link
                      href={`/dashboard/${workspaceId}/projects/${projectId}/boards/${board.id}`}
                      key={board.id}
                      className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors cursor-pointer block"
                    >
                      <div className="flex items-center gap-3">
                        <LayoutDashboard className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{board.name}</p>
                          <p className="text-xs text-muted-foreground capitalize">
                            {board.type}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <LayoutDashboard className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No boards yet</p>
                  <p className="text-sm">Create your first board to get started</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recent Documents</CardTitle>
                  <CardDescription>Recently updated documents</CardDescription>
                </div>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  New Document
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {project.documents && project.documents.length > 0 ? (
                <div className="space-y-3">
                  {project.documents.map((doc: any) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{doc.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(doc.createdAt), 'MMM d, yyyy')}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No documents yet</p>
                  <p className="text-sm">Create your first document</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}