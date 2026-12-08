import { model, models, Schema, Types, type Model } from "mongoose";

import type { ShareRole } from "@/types";

export interface DocumentShareDocument {
  _id: Types.ObjectId;
  documentId: Types.ObjectId;
  userId: Types.ObjectId;
  role: ShareRole;
  createdAt: Date;
  updatedAt: Date;
}

const documentShareSchema = new Schema<DocumentShareDocument>(
  {
    documentId: {
      type: Schema.Types.ObjectId,
      ref: "Document",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: ["viewer", "editor"],
      required: true,
      default: "viewer",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

documentShareSchema.index({ documentId: 1, userId: 1 }, { unique: true });
documentShareSchema.index({ userId: 1, updatedAt: -1 });

export const DocumentShare: Model<DocumentShareDocument> =
  (models.DocumentShare as Model<DocumentShareDocument>) ??
  model<DocumentShareDocument>("DocumentShare", documentShareSchema);
