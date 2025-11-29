/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Schema, Document } from 'mongoose';

export interface IRichTextDraft extends Document {
  userId: string;
  documentId: string;
  content: Record<string, any>; // Quill Delta format
  createdAt: Date;
  expiresAt: Date;
}

const RichTextDraftSchema = new Schema<IRichTextDraft>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    documentId: {
      type: String,
      required: true,
      index: true,
    },
    content: {
      type: Schema.Types.Mixed,
      required: true,
      default: { ops: [] },
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index - one draft per user per document
RichTextDraftSchema.index({ userId: 1, documentId: 1 }, { unique: true });

// TTL index - auto-delete expired drafts
RichTextDraftSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RichTextDraft = mongoose.models.RichTextDraft || mongoose.model<IRichTextDraft>('RichTextDraft', RichTextDraftSchema);