import mongoose, { Schema, Document } from 'mongoose';

export interface IChatMessage extends Document {
  channelId: string;
  channelType: 'workspace' | 'project' | 'task' | 'direct';
  userId: string;
  userName: string;
  userAvatar: string;
  content: string;
  mentions: string[];
  attachments: {
    url: string;
    type: string;
    name: string;
  }[];
  reactions: {
    emoji: string;
    userIds: string[];
  }[];
  threadId?: string;
  isEdited: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    channelId: {
      type: String,
      required: true,
      index: true,
    },
    channelType: {
      type: String,
      enum: ['workspace', 'project', 'task', 'direct'],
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
    content: {
      type: String,
      required: true,
    },
    mentions: {
      type: [String],
      default: [],
    },
    attachments: [
      {
        url: String,
        type: String,
        name: String,
      },
    ],
    reactions: [
      {
        emoji: String,
        userIds: [String],
      },
    ],
    threadId: {
      type: String,
      index: true,
    },
    isEdited: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient channel queries
ChatMessageSchema.index({ channelId: 1, createdAt: -1 });

export const ChatMessage = mongoose.models.ChatMessage || mongoose.model<IChatMessage>('ChatMessage', ChatMessageSchema);