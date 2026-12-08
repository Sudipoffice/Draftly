import type { JSONContent } from "@tiptap/react";
import { Types } from "mongoose";

import { Document } from "@/models/Document";
import { DocumentShare } from "@/models/DocumentShare";
import { User } from "@/models/User";
import { connectToDatabase } from "@/lib/db/connect";
import {
  canEditContent,
  canRenameDocument,
  isDocumentOwner,
  resolveDocumentRole,
} from "@/lib/permissions/document";
import { nextDefaultDocumentTitle } from "@/lib/services/default-title";
import {
  EMPTY_DOCUMENT,
  type DocumentAccessRole,
  type DocumentDTO,
  type PublicUser,
  type ShareRole,
} from "@/types";

interface LeanDocument {
  _id: Types.ObjectId;
  title: string;
  content: JSONContent;
  ownerId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

interface RoleShape {
  _id: Types.ObjectId;
  ownerId: unknown;
}

interface LeanShare {
  documentId: Types.ObjectId;
  userId: Types.ObjectId;
  role: ShareRole;
}

interface UpdateDocumentInput {
  documentId: string;
  user: PublicUser;
  title?: string;
  content?: JSONContent;
}

export type DocumentResult =
  | { status: "ok"; document: DocumentDTO }
  | { status: "not_found" }
  | { status: "forbidden" };

export interface AccessibleDocuments {
  owned: DocumentDTO[];
  shared: DocumentDTO[];
}

const pendingDefaultCreations = new Map<string, Promise<void>>();

async function withOwnerCreationLock<T>(
  ownerId: string,
  task: () => Promise<T>,
): Promise<T> {
  const previous = pendingDefaultCreations.get(ownerId) ?? Promise.resolve();
  const current = previous.catch(() => undefined).then(task);
  const settled = current.then(
    () => undefined,
    () => undefined,
  );

  pendingDefaultCreations.set(ownerId, settled);

  try {
    return await current;
  } finally {
    if (pendingDefaultCreations.get(ownerId) === settled) {
      pendingDefaultCreations.delete(ownerId);
    }
  }
}

function serialize(
  document: LeanDocument,
  ownerName: string,
  role: DocumentAccessRole,
): DocumentDTO {
  return {
    id: String(document._id),
    title: document.title,
    content: document.content ?? EMPTY_DOCUMENT,
    ownerId: String(document.ownerId),
    ownerName,
    role,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  };
}

async function getOwnerNames(
  ownerIds: Types.ObjectId[],
): Promise<Map<string, string>> {
  if (ownerIds.length === 0) {
    return new Map();
  }

  const users = await User.find({ _id: { $in: ownerIds } })
    .select("name")
    .lean<{ _id: Types.ObjectId; name: string }[]>();

  return new Map(users.map((user) => [String(user._id), user.name]));
}

async function getOwnerName(ownerId: Types.ObjectId): Promise<string> {
  const names = await getOwnerNames([ownerId]);
  return names.get(String(ownerId)) ?? "Unknown";
}

/**
 * Resolves the current user's effective role on a document, checking
 * ownership first and then an explicit share record. Never trusts a
 * client-supplied role.
 */
export async function resolveRoleForDocument(
  userId: string,
  document: RoleShape,
): Promise<DocumentAccessRole | null> {
  if (isDocumentOwner(userId, document)) {
    return "owner";
  }

  const share = await DocumentShare.findOne({
    documentId: document._id,
    userId,
  }).lean<{ role: ShareRole } | null>();

  return resolveDocumentRole(userId, document, share?.role ?? null);
}

export async function listOwnedDocuments(
  user: PublicUser,
): Promise<DocumentDTO[]> {
  await connectToDatabase();

  const documents = await Document.find({ ownerId: user.id })
    .sort({ updatedAt: -1 })
    .lean<LeanDocument[]>();

  return documents.map((document) => serialize(document, user.name, "owner"));
}

export async function listAccessibleDocuments(
  user: PublicUser,
): Promise<AccessibleDocuments> {
  await connectToDatabase();

  const [ownedDocuments, shares] = await Promise.all([
    Document.find({ ownerId: user.id })
      .sort({ updatedAt: -1 })
      .lean<LeanDocument[]>(),
    DocumentShare.find({ userId: user.id }).lean<LeanShare[]>(),
  ]);

  const roleByDocumentId = new Map(
    shares.map((share) => [String(share.documentId), share.role]),
  );
  const sharedIds = shares.map((share) => share.documentId);

  const sharedDocuments =
    sharedIds.length > 0
      ? await Document.find({ _id: { $in: sharedIds } })
          .sort({ updatedAt: -1 })
          .lean<LeanDocument[]>()
      : [];

  const ownerNames = await getOwnerNames(
    Array.from(new Set(sharedDocuments.map((document) => String(document.ownerId))))
      .map((id) => new Types.ObjectId(id)),
  );

  return {
    owned: ownedDocuments.map((document) =>
      serialize(document, user.name, "owner"),
    ),
    shared: sharedDocuments.map((document) =>
      serialize(
        document,
        ownerNames.get(String(document.ownerId)) ?? "Unknown",
        roleByDocumentId.get(String(document._id)) ?? "viewer",
      ),
    ),
  };
}

export async function listSharedDocuments(
  user: PublicUser,
): Promise<DocumentDTO[]> {
  const { shared } = await listAccessibleDocuments(user);
  return shared;
}

export async function createDocument(
  user: PublicUser,
  title?: string,
  content?: JSONContent,
): Promise<DocumentDTO> {
  await connectToDatabase();

  async function persist(resolvedTitle: string): Promise<DocumentDTO> {
    const document = new Document({
      title: resolvedTitle,
      content: content ?? EMPTY_DOCUMENT,
      ownerId: new Types.ObjectId(user.id),
    });

    await document.save();

    return serialize(document.toObject<LeanDocument>(), user.name, "owner");
  }

  if (title !== undefined) {
    return persist(title);
  }

  return withOwnerCreationLock(user.id, async () => {
    const existing = await Document.find({
      ownerId: new Types.ObjectId(user.id),
      title: /^Untitled document \d+$/i,
    })
      .select("title")
      .lean<{ title: string }[]>();

    return persist(nextDefaultDocumentTitle(existing.map((doc) => doc.title)));
  });
}

export async function getDocumentForUser(
  documentId: string,
  user: PublicUser,
): Promise<DocumentResult> {
  await connectToDatabase();

  const document = await Document.findById(documentId).lean<LeanDocument>();

  if (!document) {
    return { status: "not_found" };
  }

  const role = await resolveRoleForDocument(user.id, document);

  if (!role) {
    return { status: "forbidden" };
  }

  const ownerName =
    role === "owner" ? user.name : await getOwnerName(document.ownerId);

  return { status: "ok", document: serialize(document, ownerName, role) };
}

export async function deleteDocumentForUser(
  documentId: string,
  user: PublicUser,
): Promise<{ status: "ok" } | { status: "not_found" } | { status: "forbidden" }> {
  await connectToDatabase();

  const document = await Document.findById(documentId);

  if (!document) {
    return { status: "not_found" };
  }

  if (!isDocumentOwner(user.id, document)) {
    return { status: "forbidden" };
  }

  await Promise.all([
    DocumentShare.deleteMany({ documentId: document._id }),
    Document.deleteOne({ _id: document._id }),
  ]);

  return { status: "ok" };
}

export async function updateDocumentForUser({
  documentId,
  user,
  title,
  content,
}: UpdateDocumentInput): Promise<DocumentResult> {
  await connectToDatabase();

  const document = await Document.findById(documentId);

  if (!document) {
    return { status: "not_found" };
  }

  const role = await resolveRoleForDocument(user.id, document);

  if (!role) {
    return { status: "forbidden" };
  }

  if (content !== undefined && !canEditContent(role)) {
    return { status: "forbidden" };
  }

  if (title !== undefined && !canRenameDocument(role)) {
    return { status: "forbidden" };
  }

  if (title !== undefined) {
    document.title = title;
  }

  if (content !== undefined) {
    document.content = content;
  }

  await document.save();

  const ownerName =
    role === "owner" ? user.name : await getOwnerName(document.ownerId);

  return {
    status: "ok",
    document: serialize(document.toObject<LeanDocument>(), ownerName, role),
  };
}
