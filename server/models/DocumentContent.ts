/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Schema, Document } from 'mongoose';

export interface IDocumentContent extends Document {
  documentId: string;
  content: Record<string, any>; // Quill Delta format
  plainText: string;
  version: number;
  collaborators: string[];
  lastEditedBy: string;
  lastEditedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentContentSchema = new Schema<IDocumentContent>(
  {
    documentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    content: {
      type: Schema.Types.Mixed,
      required: true,
      default: { ops: [] }, // Quill Delta format
    },
    plainText: {
      type: String,
      default: '',
      index: 'text', // Full-text search index
    },
    version: {
      type: Number,
      default: 1,
    },
    collaborators: {
      type: [String],
      default: [],
    },
    lastEditedBy: {
      type: String,
      required: true,
    },
    lastEditedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Text search index for document content
DocumentContentSchema.index({ plainText: 'text' });

export const DocumentContent = mongoose.models.DocumentContent || mongoose.model<IDocumentContent>('DocumentContent', DocumentContentSchema);