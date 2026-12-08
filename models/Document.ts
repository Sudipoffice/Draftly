import type { JSONContent } from "@tiptap/react";
import { model, models, Schema, Types, type Model } from "mongoose";

import { EMPTY_DOCUMENT, MAX_TITLE_LENGTH } from "@/types";

export interface DocumentDocument {
  _id: Types.ObjectId;
  title: string;
  content: JSONContent;
  ownerId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const documentSchema = new Schema<DocumentDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: MAX_TITLE_LENGTH,
      default: "Untitled document",
    },
    content: {
      type: Schema.Types.Mixed,
      required: true,
      default: () => EMPTY_DOCUMENT,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    minimize: false,
  },
);

documentSchema.index({ ownerId: 1, updatedAt: -1 });

export const Document: Model<DocumentDocument> =
  (models.Document as Model<DocumentDocument>) ??
  model<DocumentDocument>("Document", documentSchema);
