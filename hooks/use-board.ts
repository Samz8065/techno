/* eslint-disable @typescript-eslint/no-explicit-any */
// ============================================================================
// File: hooks/useBoard.ts
// ============================================================================
import { useEffect, useState } from "react";
import { useBoardStore } from "@/store/use-board-store";
import { useBoardApi } from "@/hooks/use-board-api";
import { toast } from "sonner";

export function useBoard(boardId: string | null) {
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const { getBoard } = useBoardApi();

  const {
    currentBoard,
    columns,
    isLoading,
    error,
    setBoard,
    setColumns,
    setLoading,
    setError,
    reset,
  } = useBoardStore();

  // Fetch board data
  useEffect(() => {
    if (!boardId) {
      reset();
      setIsInitialLoading(false);
      return;
    }

    const fetchBoard = async () => {
      try {
        setLoading(true);
        setError(null);

        const board = await getBoard(boardId);
        setBoard(board);
      } catch (err: any) {
        const message = err.response?.data?.message || "Failed to load board";
        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
        setIsInitialLoading(false);
      }
    };

    fetchBoard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardId]);

  return {
    board: currentBoard,
    columns,
    isLoading: isInitialLoading || isLoading,
    error,
    refetch: () => {
      if (boardId) {
        getBoard(boardId).then((board) => {
          setBoard(board);
          if (board.columns) setColumns(board.columns);
        });
      }
    },
  };
}
