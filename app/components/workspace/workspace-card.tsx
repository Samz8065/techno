'use client';

import { useRouter } from 'next/navigation';
import { Workspace } from '@/types/workspace';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Users, FolderKanban } from 'lucide-react';

interface WorkspaceCardProps {
  workspace: Workspace;
}

export function WorkspaceCard({ workspace }: WorkspaceCardProps) {
  const router = useRouter();
  
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    // Force immediate navigation without prefetch
    window.location.href = `/dashboard/${workspace.id}`;
  };

  return (
    <Card 
      onClick={handleClick}
      className="hover:border-primary transition-colors cursor-pointer h-full touch-manipulation"
    >
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Avatar className="h-10 w-10 sm:h-12 sm:w-12 flex-shrink-0">
              <AvatarImage src={workspace.logoUrl || undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground">
                {getInitials(workspace.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <CardTitle className="text-base sm:text-lg truncate">{workspace.name}</CardTitle>
              <CardDescription className="text-xs truncate">
                {workspace.slug}
              </CardDescription>
            </div>
          </div>
          <Badge variant="secondary" className="text-xs flex-shrink-0">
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
        <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Users className="h-3 w-3 sm:h-4 sm:w-4" />
            <span>{workspace._count?.members || 0} members</span>
          </div>
          <div className="flex items-center gap-1">
            <FolderKanban className="h-3 w-3 sm:h-4 sm:w-4" />
            <span>{workspace._count?.projects || 0} projects</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}