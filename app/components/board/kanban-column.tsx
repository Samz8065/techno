'use client';

import { useState } from 'react';
import { MoreHorizontal, Plus, Trash2, Edit3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Column } from '@/types/board';

interface KanbanColumnProps {
  column: Column;
  isDraggingOver: boolean;
  onCreateTask: () => void;
  children: React.ReactNode;
}

export function KanbanColumn({
  column,
  isDraggingOver,
  onCreateTask,
  children,
}: KanbanColumnProps) {
  const taskCount = column.tasks.length;
  const isOverLimit = column.limit ? taskCount >= column.limit : false;

  return (
    <div className="w-[280px] sm:w-[320px] flex-shrink-0">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {column.color && (
            <div
              className="h-3 w-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: column.color }}
            />
          )}
          <h3 className="font-semibold truncate">{column.name}</h3>
          <Badge variant="secondary" className="text-xs flex-shrink-0">
            {taskCount}
            {column.limit && `/${column.limit}`}
          </Badge>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onCreateTask}
            disabled={isOverLimit}
          >
            <Plus className="h-4 w-4" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <Edit3 className="mr-2 h-4 w-4" />
                Edit Column
              </DropdownMenuItem>
              < DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Column
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div
        className={cn(
          'min-h-[300px] sm:min-h-[400px] rounded-lg border-2 border-dashed bg-muted/20 p-2 transition-colors',
          isDraggingOver && 'border-primary bg-primary/5',
          isOverLimit && 'border-destructive bg-destructive/5'
        )}
      >
        <div className="space-y-2">{children}</div>
      </div>

      {isOverLimit && (
        <p className="mt-2 text-xs text-destructive">Column limit reached</p>
      )}
    </div>
  );
}
