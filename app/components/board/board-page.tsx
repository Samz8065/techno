'use client';

import { Loader2 } from 'lucide-react';
import { KanbanBoard } from '@/app/components/board/kanban-board';
import { useBoard } from '@/hooks/use-board';
import { useRealtimeBoard } from '@/hooks/use-realtime-board';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface BoardPageProps {
  boardId: string;
}

export function BoardPage({ boardId }: BoardPageProps) {
  const { board, isLoading, error } = useBoard(boardId);
  const { isConnected } = useRealtimeBoard(boardId);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">Loading board...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center p-4">
        <Alert variant="destructive" className="max-w-md">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!board) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-muted-foreground">Board not found</p>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Connection status indicator */}
      {!isConnected && (
        <div className="bg-yellow-50 border-b border-yellow-200 px-4 py-2 text-sm text-yellow-800">
          ⚠️ Real-time updates disconnected. Reconnecting...
        </div>
      )}

      {/* Board component */}
      <KanbanBoard boardId={boardId} />
    </div>
  );
}
