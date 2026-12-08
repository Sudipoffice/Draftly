import type { DocumentAccessRole, ShareRole } from "@/types";

export interface DocumentOwnerShape {
  ownerId: unknown;
}

export function isDocumentOwner(
  userId: string,
  document: DocumentOwnerShape,
): boolean {
  return String(document.ownerId) === userId;
}

function isShareRole(role: unknown): role is ShareRole {
  return role === "editor" || role === "viewer";
}

/**
 * Pure role resolution: ownership always wins over any share record.
 * Callers resolve the persisted share (if any) and pass its role here.
 * Unknown/corrupt share values never grant access.
 */
export function resolveDocumentRole(
  userId: string,
  document: DocumentOwnerShape,
  shareRole: ShareRole | null,
): DocumentAccessRole | null {
  if (isDocumentOwner(userId, document)) {
    return "owner";
  }

  return isShareRole(shareRole) ? shareRole : null;
}

/** Anyone with a resolved role (owner, editor, viewer) may read. */
export function canViewDocument(role: DocumentAccessRole | null): boolean {
  return role === "owner" || role === "editor" || role === "viewer";
}

/** Owners and editors may change document content. */
export function canEditContent(role: DocumentAccessRole | null): boolean {
  return role === "owner" || role === "editor";
}

/** Only the owner may rename the document. */
export function canRenameDocument(role: DocumentAccessRole | null): boolean {
  return role === "owner";
}

/** Only the owner may view/manage the sharing settings. */
export function canManageSharing(role: DocumentAccessRole | null): boolean {
  return role === "owner";
}
