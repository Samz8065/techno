/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Schema, Document } from 'mongoose';

export interface IActivityLog extends Document {
  entityType: 'task' | 'project' | 'board' | 'workspace' | 'document' | 'column';
  entityId: string;
  action: 'created' | 'updated' | 'deleted' | 'moved' | 'archived' | 'restored' | 'assigned' | 'commented';
  userId: string;
  userName: string;
  userAvatar?: string;
  changes: Record<string, any>;
  metadata: Record<string, any>;
  timestamp: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>(
  {
    entityType: {
      type: String,
      enum: ['task', 'project', 'board', 'workspace', 'document', 'column'],
      required: true,
      index: true,
    },
    entityId: {
      type: String,
      required: true,
      index: true,
    },
    action: {
      type: String,
      enum: ['created', 'updated', 'deleted', 'moved', 'archived', 'restored', 'assigned', 'commented'],
      required: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    userName: {
      type: String,
      required: true,
    },
    userAvatar: {
      type: String,
      default: '',
    },
    changes: {
      type: Schema.Types.Mixed,
      default: {},
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
  }
);

// Compound indexes for efficient queries
ActivityLogSchema.index({ entityId: 1, timestamp: -1 });
ActivityLogSchema.index({ userId: 1, timestamp: -1 });
ActivityLogSchema.index({ entityType: 1, timestamp: -1 });

// TTL index - auto-delete logs older than 90 days
ActivityLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7776000 });

export const ActivityLog = mongoose.models.ActivityLog || mongoose.model<IActivityLog>('ActivityLog', ActivityLogSchema);