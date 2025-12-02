/* eslint-disable @typescript-eslint/no-explicit-any */
import { useBoardStore } from '@/store/use-board-store';
import { boardApi } from '@/lib/board.api';
import { useSocketEmit } from '@/hooks/use-socket-emit';
import { useBoardApi } from '@/hooks/use-board-api';
import { toast } from 'sonner';
import type { CreateColumnInput, UpdateColumnInput } from '@/types/board';

export function useColumns() {
  const { createColumn: createColumnApi, updateColumn: updateColumnApi, deleteColumn: deleteColumnApi } = useBoardApi();
  const { addColumn, updateColumn: updateColumnStore, removeColumn, currentBoard } = useBoardStore();
  const { emitColumnCreated, emitColumnUpdated, emitColumnDeleted } = useSocketEmit();

  const createColumn = async (input: CreateColumnInput) => {
    try {
      const column = await createColumnApi(input);
      addColumn({ ...column, tasks: [] });
      toast.success('Column created successfully');

      // Emit socket event if a board is selected
      if (currentBoard?.id) {
        emitColumnCreated(currentBoard.id, column);
      }

      return column;
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to create column';
      toast.error(message);
      throw err;
    }
  };

  const updateColumn = async (columnId: string, input: UpdateColumnInput) => {
    try {
      const column = await updateColumnApi(columnId, input);
      updateColumnStore(columnId, column);
      toast.success('Column updated successfully');

      if (currentBoard?.id) {
        emitColumnUpdated(currentBoard.id, column);
      }

      return column;
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to update column';
      toast.error(message);
      throw err;
    }
  };

  const deleteColumn = async (columnId: string) => {
    try {
      await deleteColumnApi(columnId);
      removeColumn(columnId);
      toast.success('Column deleted successfully');

      if (currentBoard?.id) {
        emitColumnDeleted(currentBoard.id, columnId);
      }
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to delete column';
      toast.error(message);
      throw err;
    }
  };

  return {
    createColumn,
    updateColumn,
    deleteColumn,
  };
}
