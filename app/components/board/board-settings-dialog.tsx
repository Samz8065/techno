'use client';

import { useState, useEffect } from 'react';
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
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useBoardApi } from '@/hooks/use-board-api';
import { useBoardStore } from '@/store/use-board-store';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';

const formSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters').max(50),
  description: z.string().max(500).optional(),
});

type FormData = z.infer<typeof formSchema>;

interface BoardSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  boardId: string;
}

export function BoardSettingsDialog({ open, onClose, boardId }: BoardSettingsDialogProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { updateBoard, deleteBoard } = useBoardApi();
  const { currentBoard } = useBoardStore();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      description: '',
    },
  });

  useEffect(() => {
    if (currentBoard) {
      form.reset({
        name: currentBoard.name,
        description: currentBoard.description || '',
      });
    }
  }, [currentBoard, form]);

  const onSubmit = async (data: FormData) => {
    try {
      setLoading(true);
      await updateBoard(boardId, {
        name: data.name,
        description: data.description,
      });
      
      toast.success('Board updated successfully');
      onClose();
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to update board';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this board? This action cannot be undone.')) {
      return;
    }

    try {
      setLoading(true);
      await deleteBoard(boardId);
      toast.success('Board deleted successfully');
      onClose();
      // Redirect to project page or dashboard
      // Assuming URL structure: /dashboard/[workspaceId]/projects/[projectId]/boards/[boardId]
      // We want to go up two levels to /dashboard/[workspaceId]/projects/[projectId]
      const pathParts = window.location.pathname.split('/');
      const projectPath = pathParts.slice(0, -2).join('/');
      router.push(projectPath);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to delete board';
      toast.error(message);
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl">Board Settings</DialogTitle>
          <DialogDescription className="text-sm">
            Manage your board settings and preferences.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 sm:space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Board Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Sprint Planning" {...field} />
                  </FormControl>
                  <FormDescription className="text-xs">
                    The name of your board.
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
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="A brief description of this board..."
                      className="resize-none"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Optional description for your board.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 pt-4 border-t">
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                disabled={loading}
                className="w-full sm:w-auto"
                size="sm"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Board
              </Button>

              <div className="flex gap-2 sm:gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  disabled={loading}
                  className="flex-1 sm:flex-initial"
                  size="sm"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={loading} className="flex-1 sm:flex-initial" size="sm">
                  {loading ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
