/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Schema, Document } from 'mongoose';

export interface INotification extends Document {
  userId: string;
  type: 'mention' | 'assignment' | 'comment' | 'due_soon' | 'overdue' | 'status_change' | 'invite';
  title: string;
  message: string;
  actionUrl: string;
  isRead: boolean;
  senderId?: string;
  senderName?: string;
  senderAvatar?: string;
  metadata: Record<string, any>;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['mention', 'assignment', 'comment', 'due_soon', 'overdue', 'status_change', 'invite'],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    actionUrl: {
      type: String,
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    senderId: {
      type: String,
    },
    senderName: {
      type: String,
    },
    senderAvatar: {
      type: String,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient user queries
NotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

// TTL index - auto-delete read notifications older than 30 days
NotificationSchema.index({ createdAt: 1, isRead: 1 }, { 
  expireAfterSeconds: 2592000,
  partialFilterExpression: { isRead: true }
});

export const Notification = mongoose.models.Notification || mongoose.model<INotification>('Notification', NotificationSchema);