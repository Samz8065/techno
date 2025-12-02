/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import {
  X,
  Calendar,
  User,
  Tag,
  Clock,
  Trash2,
  Copy,
  ExternalLink,
  MoreHorizontal,
  Edit3,
  Save,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TaskComments } from './task-comments';
import { TaskActivity } from './task-activity';
import { useTasks } from '@/hooks/use-tasks';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import type { Task } from '@/types/board';

interface TaskDetailDialogProps {
  task: Task | null;
  open: boolean;
  onClose: () => void;
}

export function TaskDetailDialog({ task, open, onClose }: TaskDetailDialogProps) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [localTitle, setLocalTitle] = useState('');
  const [localDescription, setLocalDescription] = useState('');

  const { updateTask, deleteTask } = useTasks();

  useEffect(() => {
    if (task) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocalTitle(task.title);
      setLocalDescription(task.description || '');
    }
  }, [task]);

  if (!task) return null;

  const handleSaveTitle = async () => {
    if (localTitle.trim() && localTitle !== task.title) {
      await updateTask(task.id, { title: localTitle.trim() });
    }
    setIsEditingTitle(false);
  };

  const handleSaveDescription = async () => {
    if (localDescription !== task.description) {
      await updateTask(task.id, { description: localDescription });
    }
    setIsEditingDescription(false);
  };

  const handlePriorityChange = async (priority: any) => {
    await updateTask(task.id, { priority });
  };

  const handleStatusChange = async (status: any) => {
    await updateTask(task.id, { status });
  };

  const handleDueDateChange = async (dueDate: string) => {
    await updateTask(task.id, { dueDate: dueDate || null });
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this task?')) {
      await deleteTask(task.id);
      onClose();
    }
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?task=${task.id}`;
    navigator.clipboard.writeText(url);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0">
        <DialogHeader className="px-6 pt-6 pb-4">
          <div className="flex items-start justify-between">
            <div className="flex-1 space-y-3">
              {/* Title */}
              {isEditingTitle ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={localTitle}
                    onChange={(e) => setLocalTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveTitle();
                      if (e.key === 'Escape') setIsEditingTitle(false);
                    }}
                    className="text-2xl font-bold"
                    autoFocus
                  />
                  <Button size="sm" onClick={handleSaveTitle}>
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <DialogTitle
                  className="text-2xl font-bold cursor-pointer hover:text-primary"
                  onClick={() => setIsEditingTitle(true)}
                >
                  {task.title}
                </DialogTitle>
              )}

              {/* Metadata badges */}
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="outline" className="text-xs">
                  Task-{task.id.slice(0, 8)}
                </Badge>
                
                {task.tags?.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Actions */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreHorizontal className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleCopyLink}>
                  <Copy className="mr-2 h-4 w-4" />
                  Copy Link
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Open in New Tab
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleDelete} className="text-destructive">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Task
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-6 px-6">
          {/* Main Content - 2 columns */}
          <div className="col-span-2 space-y-6">
            {/* Description */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold">Description</h3>
                {!isEditingDescription && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditingDescription(true)}
                  >
                    <Edit3 className="h-3 w-3" />
                  </Button>
                )}
              </div>

              {isEditingDescription ? (
                <div className="space-y-2">
                  <Textarea
                    value={localDescription}
                    onChange={(e) => setLocalDescription(e.target.value)}
                    rows={6}
                    placeholder="Add a description..."
                    className="resize-none"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleSaveDescription}>
                      Save
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setLocalDescription(task.description || '');
                        setIsEditingDescription(false);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  className={cn(
                    'text-sm text-muted-foreground cursor-pointer hover:bg-muted/50 rounded p-2 min-h-[100px]',
                    !task.description && 'italic'
                  )}
                  onClick={() => setIsEditingDescription(true)}
                >
                  {task.description || 'Click to add a description...'}
                </div>
              )}
            </div>

            <Separator />

            {/* Tabs for Comments and Activity */}
            <Tabs defaultValue="comments" className="w-full">
              <TabsList>
                <TabsTrigger value="comments">
                  Comments {task._count?.comments ? `(${task._count.comments})` : ''}
                </TabsTrigger>
                <TabsTrigger value="activity">Activity</TabsTrigger>
              </TabsList>
              
              <TabsContent value="comments" className="mt-4">
                <TaskComments taskId={task.id} />
              </TabsContent>
              
              <TabsContent value="activity" className="mt-4">
                <TaskActivity taskId={task.id} />
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar - 1 column */}
          <div className="space-y-6">
            {/* Status */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-2 block">
                STATUS
              </label>
              <Select value={task.status} onValueChange={handleStatusChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">To Do</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                  <SelectItem value="blocked">Blocked</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Priority */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-2 block">
                PRIORITY
              </label>
              <Select value={task.priority} onValueChange={handlePriorityChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Assignee */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-2 block">
                ASSIGNEE
              </label>
              {task.assignee ? (
                <div className="flex items-center gap-2 p-2 rounded border">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={task.assignee.avatarUrl || undefined} />
                    <AvatarFallback>
                      {task.assignee.name?.[0] || task.assignee.email[0].toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {task.assignee.name || task.assignee.email}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {task.assignee.email}
                    </p>
                  </div>
                </div>
              ) : (
                <Button variant="outline" className="w-full justify-start">
                  <User className="mr-2 h-4 w-4" />
                  Assign to...
                </Button>
              )}
            </div>

            {/* Due Date */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-2 block">
                DUE DATE
              </label>
              <Input
                type="date"
                value={task.dueDate ? format(new Date(task.dueDate), 'yyyy-MM-dd') : ''}
                onChange={(e) => handleDueDateChange(e.target.value)}
              />
              {task.dueDate && (
                <p className="text-xs text-muted-foreground mt-1">
                  {format(new Date(task.dueDate), 'PPP')}
                </p>
              )}
            </div>

            {/* Estimate */}
            {task.estimate && (
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-2 block">
                  ESTIMATE
                </label>
                <div className="flex items-center gap-2 p-2 rounded border">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{task.estimate}h</span>
                </div>
              </div>
            )}

            <Separator />

            {/* Created by */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-2 block">
                CREATED BY
              </label>
              <div className="flex items-center gap-2">
                <Avatar className="h-6 w-6">
                  <AvatarImage src={task.creator?.avatarUrl || undefined} />
                  <AvatarFallback className="text-xs">
                    {task.creator?.name?.[0] || task.creator?.email[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-xs font-medium">
                    {task.creator?.name || task.creator?.email}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(task.createdAt), 'PPp')}
                  </p>
                </div>
              </div>
            </div>

            {/* Last updated */}
            {task.updatedAt !== task.createdAt && (
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-2 block">
                  LAST UPDATED
                </label>
                <p className="text-xs">
                  {format(new Date(task.updatedAt), 'PPp')}
                </p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}