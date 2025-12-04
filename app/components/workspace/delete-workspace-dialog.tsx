'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useWorkspaces } from '@/hooks/use-workspace';
import { Trash2, AlertTriangle } from 'lucide-react';
import { Workspace } from '@/types/workspace';

interface DeleteWorkspaceDialogProps {
  workspace: Workspace;
  children?: React.ReactNode;
}

export function DeleteWorkspaceDialog({ workspace, children }: DeleteWorkspaceDialogProps) {
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const router = useRouter();
  const { deleteWorkspace, loading } = useWorkspaces({ skipFetch: true });

  const handleDelete = async () => {
    if (confirmText !== workspace.name) {
      return;
    }

    try {
      await deleteWorkspace(workspace.id);
      setOpen(false);
      router.push('/dashboard');
    } catch (error) {
      // Error handled by hook
      console.error('Failed to delete workspace:', error);
    }
  };

  const isConfirmValid = confirmText === workspace.name;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button variant="destructive" size="sm">
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Workspace
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            <DialogTitle>Delete Workspace</DialogTitle>
          </div>
          <DialogDescription>
            This action cannot be undone. This will permanently delete the workspace and all
            associated projects, boards, and data.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
            <p className="text-sm font-medium mb-2">You are about to delete:</p>
            <p className="text-sm font-semibold">{workspace.name}</p>
            <p className="text-xs text-muted-foreground mt-1">ID: {workspace.id}</p>
          </div>

          <div>
            <label className="text-sm font-medium">
              Type <span className="font-bold text-destructive">{workspace.name}</span> to confirm
            </label>
            <Input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Enter workspace name"
              className="mt-2"
              autoComplete="off"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOpen(false);
                setConfirmText('');
              }}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={!isConfirmValid || loading}
            >
              {loading ? 'Deleting...' : 'Delete Workspace'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
