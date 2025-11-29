'use client';

import Link from 'next/link';
import { Workspace } from '@/types/workspace';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Users, FolderKanban } from 'lucide-react';

interface WorkspaceCardProps {
  workspace: Workspace;
}

export function WorkspaceCard({ workspace }: WorkspaceCardProps) {
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Link href={`/dashboard/${workspace.id}`}>
      <Card className="hover:border-primary transition-colors cursor-pointer h-full">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarImage src={workspace.logoUrl || undefined} />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {getInitials(workspace.name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-lg">{workspace.name}</CardTitle>
                <CardDescription className="text-xs">
                  {workspace.slug}
                </CardDescription>
              </div>
            </div>
            <Badge variant="secondary" className="text-xs">
              {workspace.plan}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {workspace.description && (
            <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
              {workspace.description}
            </p>
          )}
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span>{workspace._count?.members || 0} members</span>
            </div>
            <div className="flex items-center gap-1">
              <FolderKanban className="h-4 w-4" />
              <span>{workspace._count?.projects || 0} projects</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}