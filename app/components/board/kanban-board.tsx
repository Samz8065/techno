'use client';

import { useState } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Plus, MoreHorizontal, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { KanbanColumn } from './kanban-column';
import { TaskCard } from './task-card';
import { CreateTaskDialog } from './create-task-dialog';
import { CreateColumnDialog } from './create-column-dialog';
import { TaskDetailDialog } from './task-detail-dialog';
import { useBoardStore } from '@/store/use-board-store';
import { useTasks } from '@/hooks/use-tasks';
import type { Task } from '@/types/board';

interface KanbanBoardProps {
  boardId: string;
}

export function KanbanBoard({ boardId }: KanbanBoardProps) {
  const { columns } = useBoardStore();
  const { moveTask } = useTasks();
  
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [createTaskColumnId, setCreateTaskColumnId] = useState<string | null>(null);
  const [showCreateColumn, setShowCreateColumn] = useState(false);

  const handleDragEnd = async (result: DropResult) => {
    const { source, destination, draggableId } = result;

    // Dropped outside a droppable area
    if (!destination) return;

    // Dropped in same position
    if (
      source.droppableId === destination.droppableId &&
      source.index === destination.index
    ) {
      return;
    }

    try {
      await moveTask(draggableId, {
        targetColumnId: destination.droppableId,
        newPosition: destination.index,
      });
    } catch (error) {
      console.error('Failed to move task:', error);
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div>
          <h2 className="text-2xl font-bold">Board</h2>
          <p className="text-sm text-muted-foreground">
            {columns.length} columns · {columns.reduce((acc, col) => acc + col.tasks.length, 0)} tasks
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </Button>
          <Button size="sm" onClick={() => setShowCreateColumn(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Column
          </Button>
        </div>
      </div>

      {/* Board */}
      <div className="flex-1 overflow-hidden">
        <DragDropContext onDragEnd={handleDragEnd}>
          <ScrollArea className="h-full w-full">
            <div className="flex gap-4 p-6">
              {columns.map((column) => (
                <Droppable key={column.id} droppableId={column.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="flex-shrink-0"
                    >
                      <KanbanColumn
                        column={column}
                        isDraggingOver={snapshot.isDraggingOver}
                        onCreateTask={() => setCreateTaskColumnId(column.id)}
                      >
                        {column.tasks.map((task, index) => (
                          <Draggable
                            key={task.id}
                            draggableId={task.id}
                            index={index}
                          >
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                              >
                                <TaskCard
                                  task={task}
                                  isDragging={snapshot.isDragging}
                                  onClick={() => setSelectedTask(task)}
                                />
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </KanbanColumn>
                    </div>
                  )}
                </Droppable>
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </DragDropContext>
      </div>

      {/* Dialogs */}
      <CreateTaskDialog
        columnId={createTaskColumnId}
        open={!!createTaskColumnId}
        onClose={() => setCreateTaskColumnId(null)}
      />

      <CreateColumnDialog
        boardId={boardId}
        open={showCreateColumn}
        onClose={() => setShowCreateColumn(false)}
      />

      <TaskDetailDialog
        task={selectedTask}
        open={!!selectedTask}
        onClose={() => setSelectedTask(null)}
      />
    </div>
  );
}