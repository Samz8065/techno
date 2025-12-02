'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useBoardApi } from '@/hooks/use-board-api';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import type { BoardType } from '@/types/board';

const formSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters').max(50),
  description: z.string().max(500).optional(),
  type: z.enum(['kanban', 'list', 'calendar', 'timeline']),
});

type FormData = z.infer<typeof formSchema>;

interface CreateBoardDialogProps {
  projectId: string;
  workspaceId: string;
  children?: React.ReactNode;
}

export function CreateBoardDialog({ projectId, workspaceId, children }: CreateBoardDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { createBoard } = useBoardApi();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      description: '',
      type: 'kanban',
    },
  });

  const onSubmit = async (data: FormData) => {
    try {
      setLoading(true);
      const board = await createBoard(projectId, {
        name: data.name,
        description: data.description,
        type: data.type,
      });
      
      toast.success('Board created successfully');
      setOpen(false);
      form.reset();
      
      // Navigate to the newly created board
      router.push(`/dashboard/${workspaceId}/projects/${projectId}/boards/${board.id}`);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to create board';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const boardTypes: { value: BoardType; label: string; description: string }[] = [
    {
      value: 'kanban',
      label: 'Kanban',
      description: 'Visual board with columns for task workflow',
    },
    {
      value: 'list',
      label: 'List',
      description: 'Simple list view for tasks',
    },
    {
      value: 'calendar',
      label: 'Calendar',
      description: 'Time-based view for scheduling',
    },
    {
      value: 'timeline',
      label: 'Timeline',
      description: 'Gantt-style timeline view',
    },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Board
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Create Board</DialogTitle>
          <DialogDescription>
            Create a new board to organize and track your tasks.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Board Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Sprint Planning"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Give your board a descriptive name.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="A brief description of this board..."
                      className="resize-none"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Board Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a board type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {boardTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          <div className="flex flex-col items-start">
                            <span className="font-medium">{type.label}</span>
                            <span className="text-xs text-muted-foreground">
                              {type.description}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Choose how you want to visualize your tasks.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Creating...' : 'Create Board'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
