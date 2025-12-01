'use client';

import Link from 'next/link';
import { Project } from '@/types/project';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LayoutDashboard, FileText, Calendar, Archive } from 'lucide-react';
import { format } from 'date-fns';

interface ProjectCardProps {
  project: Project;
  workspaceId: string;
}

export function ProjectCard({ project, workspaceId }: ProjectCardProps) {
  const isArchived = project.status === 'archived';

  return (
    <Link href={`/dashboard/${workspaceId}/projects/${project.id}`}>
      <Card className={`hover:border-primary transition-colors cursor-pointer h-full ${isArchived ? 'opacity-60' : ''}`}>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold text-lg"
                style={{ backgroundColor: project.color || '#3b82f6' }}
              >
                {project.key}
              </div>
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  {project.name}
                  {isArchived && (
                    <Badge variant="secondary" className="text-xs">
                      <Archive className="h-3 w-3 mr-1" />
                      Archived
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription className="text-xs">
                  {project.key} • Created by {project.creator?.name || 'Unknown'}
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {project.description && (
            <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
              {project.description}
            </p>
          )}
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <LayoutDashboard className="h-4 w-4" />
              <span>{project._count?.boards || 0} boards</span>
            </div>
            <div className="flex items-center gap-1">
              <FileText className="h-4 w-4" />
              <span>{project._count?.documents || 0} docs</span>
            </div>
          </div>
          {(project.startDate || project.endDate) && (
            <div className="mt-3 pt-3 border-t">
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                {project.startDate && (
                  <span>{format(new Date(project.startDate), 'MMM d')}</span>
                )}
                {project.startDate && project.endDate && <span>→</span>}
                {project.endDate && (
                  <span>{format(new Date(project.endDate), 'MMM d, yyyy')}</span>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}