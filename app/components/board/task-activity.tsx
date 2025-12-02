/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useEffect } from 'react';
import { Clock, Edit3, Trash2, Move, Plus } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format } from 'date-fns';

interface ActivityItem {
  id: string;
  action: string;
  userId: string;
  userName: string;
  createdAt: string;
  changes?: any;
  metadata?: any;
}

interface TaskActivityProps {
  taskId: string;
}

const activityIcons: Record<string, any> = {
  created: Plus,
  updated: Edit3,
  moved: Move,
  deleted: Trash2,
};

export function TaskActivity({ taskId }: TaskActivityProps) {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // TODO: Fetch activity log from API
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsLoading(false);
  }, [taskId]);

  const getActivityMessage = (activity: ActivityItem) => {
    switch (activity.action) {
      case 'created':
        return 'created this task';
      case 'updated':
        return 'updated this task';
      case 'moved':
        return 'moved this task';
      case 'deleted':
        return 'deleted this task';
      default:
        return activity.action;
    }
  };

  return (
    <ScrollArea className="h-[400px]">
      {activities.length === 0 ? (
        <div className="text-center py-8 text-sm text-muted-foreground">
          No activity yet
        </div>
      ) : (
        <div className="space-y-4">
          {activities.map((activity) => {
            const Icon = activityIcons[activity.action] || Clock;
            
            return (
              <div key={activity.id} className="flex gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex-1 space-y-1">
                  <div>
                    <span className="text-sm font-semibold">{activity.userName}</span>
                    <span className="text-sm text-muted-foreground">
                      {' '}
                      {getActivityMessage(activity)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(activity.createdAt), 'PPp')}
                  </p>
                  
                  {/* Show changes if available */}
                  {activity.changes && Object.keys(activity.changes).length > 0 && (
                    <div className="mt-2 rounded bg-muted p-2 text-xs">
                      {Object.entries(activity.changes).map(([key, value]: [string, any]) => (
                        <div key={key} className="flex gap-2">
                          <span className="font-medium capitalize">{key}:</span>
                          <span className="text-muted-foreground">
                            {value.old} → {value.new}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ScrollArea>
  );
}