import type { JSONContent } from "@tiptap/react";

export type ShareRole = "editor" | "viewer";
export type DocumentAccessRole = "owner" | ShareRole;

export interface PublicUser {
  id: string;
  name: string;
  email: string;
}

export interface DocumentDTO {
  id: string;
  title: string;
  content: JSONContent;
  ownerId: string;
  ownerName: string;
  role: DocumentAccessRole;
  createdAt: string;
  updatedAt: string;
}

export interface CollaboratorDTO {
  userId: string;
  name: string;
  email: string;
  role: DocumentAccessRole;
  sharedAt: string | null;
}

export const EMPTY_DOCUMENT: JSONContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export const MAX_TITLE_LENGTH = 200;
