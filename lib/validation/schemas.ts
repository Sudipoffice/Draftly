import type { JSONContent } from "@tiptap/react";
import { z } from "zod";

import { MAX_IMPORT_BYTES } from "@/lib/import/constants";
import { MAX_TITLE_LENGTH } from "@/types";

export const documentIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid document id");

export const userIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid user id");

export const shareRoleSchema = z.enum(["viewer", "editor"], {
  message: "Role must be viewer or editor",
});

export const grantShareSchema = z.object({
  userId: userIdSchema,
  role: shareRoleSchema,
});

export const updateShareSchema = z.object({
  role: shareRoleSchema,
});

export const loginSchema = z.object({
  userId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user id"),
});

const titleSchema = z
  .string()
  .trim()
  .min(1, "Title cannot be empty")
  .max(MAX_TITLE_LENGTH, `Title must be ${MAX_TITLE_LENGTH} characters or fewer`);

export const createDocumentSchema = z.object({
  title: titleSchema.optional(),
});

export const tiptapContentSchema = z
  .custom<JSONContent>(
    (value) => {
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return false;
      }
      return (value as { type?: unknown }).type === "doc";
    },
    { message: "Content must be a Tiptap JSON document" },
  )
  .refine((value) => JSON.stringify(value).length <= 1_000_000, {
    message: "Document content is too large",
  });

export const updateDocumentSchema = z
  .object({
    title: titleSchema.optional(),
    content: tiptapContentSchema.optional(),
  })
  .refine(
    (data) => data.title !== undefined || data.content !== undefined,
    { message: "Provide a title or content to update" },
  );

export const importDocumentSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(1, "File name is required")
    .max(255, "File name is too long"),
  content: z
    .string()
    .min(1, "The file is empty")
    .max(MAX_IMPORT_BYTES, "File is too large (2 MB max)"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
