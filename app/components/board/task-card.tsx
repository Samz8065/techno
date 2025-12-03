'use client';

import { Calendar, MessageSquare, Paperclip, User } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import type { Task } from '@/types/board';

interface TaskCardProps {
  task: Task;
  isDragging: boolean;
  onClick: () => void;
}

const priorityColors = {
  low: 'bg-gray-100 text-gray-700 border-gray-200',
  medium: 'bg-blue-100 text-blue-700 border-blue-200',
  high: 'bg-orange-100 text-orange-700 border-orange-200',
  urgent: 'bg-red-100 text-red-700 border-red-200',
};

export function TaskCard({ task, isDragging, onClick }: TaskCardProps) {
  return (
    <Card
      className={cn(
        'group cursor-pointer transition-all hover:shadow-md active:scale-95',
        isDragging && 'rotate-3 opacity-50 shadow-2xl'
      )}
      onClick={onClick}
    >
      <CardContent className="p-2.5 sm:p-3">
        {/* Tags */}
        {task.tags && task.tags.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1">
            {task.tags.slice(0, 2).map((tag) => (
              <Badge key={tag} variant="outline" className="text-[10px] sm:text-xs">
                {tag}
              </Badge>
            ))}
            {task.tags.length > 2 && (
              <Badge variant="outline" className="text-[10px] sm:text-xs">
                +{task.tags.length - 2}
              </Badge>
            )}
          </div>
        )}

        {/* Title */}
        <h4 className="mb-2 line-clamp-2 text-xs sm:text-sm font-medium">{task.title}</h4>

        {/* Description - hidden on very small screens */}
        {task.description && (
          <p className="hidden xs:block mb-3 line-clamp-2 text-xs text-muted-foreground">
            {task.description}
          </p>
        )}

        {/* Metadata */}
        <div className="flex items-center justify-between text-[10px] sm:text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            {/* Due Date */}
            {task.dueDate && (
              <div
                className={cn(
                  'flex items-center gap-1',
                  new Date(task.dueDate) < new Date() && 'text-destructive'
                )}
              >
                <Calendar className="h-3 w-3" />
                <span className="hidden xs:inline">{format(new Date(task.dueDate), 'MMM d')}</span>
                <span className="xs:hidden">{format(new Date(task.dueDate), 'M/d')}</span>
              </div>
            )}

            {/* Comments Count */}
            {task._count && task._count.comments > 0 && (
              <div className="flex items-center gap-1">
                <MessageSquare className="h-3 w-3" />
                <span>{task._count.comments}</span>
              </div>
            )}
          </div>

          {/* Priority Badge */}
          <Badge
            variant="outline"
            className={cn('text-[10px] sm:text-xs', priorityColors[task.priority])}
          >
            {task.priority}
          </Badge>
        </div>

        {/* Assignee */}
        {task.assignee && (
          <div className="mt-2.5 sm:mt-3 flex items-center gap-2 border-t pt-2">
            <Avatar className="h-5 w-5 sm:h-6 sm:w-6">
              <AvatarImage src={task.assignee.avatarUrl || undefined} />
              <AvatarFallback className="text-[10px] sm:text-xs">
                {task.assignee.name?.[0] || task.assignee.email[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="text-[10px] sm:text-xs text-muted-foreground truncate">
              {task.assignee.name || task.assignee.email}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
