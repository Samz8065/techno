/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect } from "react";
import { Clock, Edit3, Trash2, Move, Plus, Loader2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format, isToday, isYesterday } from "date-fns";
import { boardApi } from "@/lib/board.api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useBoardStore } from "@/store/use-board-store";

interface ActivityItem {
  id: string;
  action: string;
  userId: string;
  userName: string;
  timestamp: string;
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
  commented: Edit3,
};

function getDateLabel(date: Date) {
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, "MMMM dd, yyyy");
}

export function TaskActivity({ taskId }: TaskActivityProps) {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { columns } = useBoardStore();

  useEffect(() => {
    const fetchActivity = async () => {
      try {
        setIsLoading(true);
        const data = await boardApi.getTaskActivity(taskId);
        setActivities(data);
      } catch (error) {
        console.error("Failed to fetch activity:", error);
        toast.error("Failed to load activity");
      } finally {
        setIsLoading(false);
      }
    };

    if (taskId) {
      fetchActivity();
    }
  }, [taskId]);

  const getActivityMessage = (activity: ActivityItem) => {
    switch (activity.action) {
      case "created":
        return "created this task";
      case "updated":
        return "updated this task";
      case "moved":
        return "moved this task";
      case "deleted":
        return "deleted this task";
      case "commented":
        return "commented on this task";
      default:
        return activity.action;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Group by human readable date
  const grouped = activities.reduce((map, activity) => {
    const d = new Date(activity.timestamp);
    const label = getDateLabel(d);
    map[label] = map[label] ? [...map[label], activity] : [activity];
    return map;
  }, {} as Record<string, ActivityItem[]>);

  return (
    <ScrollArea className="h-[400px] pr-2">
      {activities.length === 0 ? (
        <div className="text-center py-8 text-sm text-muted-foreground">
          No activity yet
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([group, items]) => (
            <div key={group}>
              <p className="text-xs font-medium text-muted-foreground uppercase mb-3 tracking-wide">
                {group}
              </p>

              <div className="relative pl-6 space-y-6">
                {/* Timeline line */}
                <div className="absolute left-[14px] top-2 bottom-2 w-[2px] bg-border rounded-full" />

                {items.map((activity, index) => {
                  const Icon = activityIcons[activity.action] || Clock;

                  return (
                    <div
                      key={`${activity.id}-${index}`}
                      className={cn(
                        "relative flex gap-3 animate-in fade-in slide-in-from-bottom-1 duration-200 ease-out"
                      )}
                    >
                      {/* Timeline node */}
                      <div className="absolute -left-[14px] flex h-3 w-3 items-center justify-center">
                        <div className="h-3 w-3 rounded-full bg-primary/60 border border-primary" />
                      </div>

                      {/* Icon bubble */}
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                      </div>

                      {/* Content */}
                      <div className="flex-1 space-y-1">
                        <div>
                          <span className="text-sm font-semibold">
                            {activity.userName}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {" "}
                            {getActivityMessage(activity)}
                          </span>
                        </div>

                        <p className="text-xs text-muted-foreground">
                          {format(new Date(activity.timestamp), "PPp")}
                        </p>

                        {/* Revealed changes */}
                        {activity.changes &&
                          Object.keys(activity.changes).length > 0 && (
                            <div className="mt-2 rounded bg-muted/50 p-2 text-xs animate-in fade-in slide-in-from-left-1">
                              {Object.entries(activity.changes).map(
                                ([key, value], index) => {
                                  const v = value as {
                                    old: string;
                                    new: string;
                                  };
                                  
                                  let displayKey = key;
                                  let displayOld = v.old;
                                  let displayNew = v.new;

                                  if (key === 'columnId' || key === 'column') {
                                    displayKey = 'Column';
                                    const oldCol = columns.find(c => c.id === v.old);
                                    const newCol = columns.find(c => c.id === v.new);
                                    if (oldCol) displayOld = oldCol.name;
                                    if (newCol) displayNew = newCol.name;
                                  }

                                  return (
                                    <div
                                      key={`${activity.id}-${key}-${index}`}
                                      className="flex gap-2"
                                    >
                                      <span className="font-medium capitalize">
                                        {displayKey}:
                                      </span>
                                      <span className="text-muted-foreground">
                                        {displayOld} → {displayNew}
                                      </span>
                                    </div>
                                  );
                                }
                              )}
                            </div>
                          )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </ScrollArea>
  );
}
