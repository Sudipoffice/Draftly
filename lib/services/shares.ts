import { Types } from "mongoose";

import { Document } from "@/models/Document";
import { DocumentShare } from "@/models/DocumentShare";
import { User } from "@/models/User";
import { connectToDatabase } from "@/lib/db/connect";
import { isDocumentOwner } from "@/lib/permissions/document";
import type {
  CollaboratorDTO,
  ShareRole,
} from "@/types";

interface LeanDocument {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
}

interface LeanShare {
  documentId: Types.ObjectId;
  userId: Types.ObjectId;
  role: ShareRole;
  createdAt: Date;
}

interface LeanUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
}

export type CollaboratorsResult =
  | { status: "ok"; owner: CollaboratorDTO; collaborators: CollaboratorDTO[] }
  | { status: "not_found" }
  | { status: "forbidden" };

export type ShareMutationResult =
  | { status: "ok"; collaborator: CollaboratorDTO }
  | { status: "not_found" }
  | { status: "forbidden" }
  | { status: "conflict" }
  | { status: "user_not_found" }
  | { status: "bad_request"; message: string };

export type ShareDeleteResult =
  | { status: "ok" }
  | { status: "not_found" }
  | { status: "forbidden" }
  | { status: "bad_request"; message: string };

function toCollaborator(
  user: LeanUser,
  role: CollaboratorDTO["role"],
  sharedAt: string | null,
): CollaboratorDTO {
  return {
    userId: String(user._id),
    name: user.name,
    email: user.email,
    role,
    sharedAt,
  };
}

export async function listCollaborators(
  documentId: string,
  actorId: string,
): Promise<CollaboratorsResult> {
  await connectToDatabase();

  const document = await Document.findById(documentId).lean<LeanDocument | null>();

  if (!document) {
    return { status: "not_found" };
  }

  if (!isDocumentOwner(actorId, document)) {
    return { status: "forbidden" };
  }

  const shares = await DocumentShare.find({ documentId: document._id })
    .sort({ createdAt: 1 })
    .lean<LeanShare[]>();

  const userIds = [document.ownerId, ...shares.map((share) => share.userId)];
  const users = await User.find({ _id: { $in: userIds } }).lean<LeanUser[]>();
  const userById = new Map(users.map((user) => [String(user._id), user]));

  const ownerUser = userById.get(String(document.ownerId));

  if (!ownerUser) {
    return { status: "not_found" };
  }

  return {
    status: "ok",
    owner: toCollaborator(ownerUser, "owner", null),
    collaborators: shares.flatMap((share) => {
      const user = userById.get(String(share.userId));
      if (!user) return [];
      return [toCollaborator(user, share.role, share.createdAt.toISOString())];
    }),
  };
}

interface GrantAccessInput {
  documentId: string;
  actorId: string;
  targetUserId: string;
  role: ShareRole;
}

export async function grantAccess({
  documentId,
  actorId,
  targetUserId,
  role,
}: GrantAccessInput): Promise<ShareMutationResult> {
  await connectToDatabase();

  const document = await Document.findById(documentId).lean<LeanDocument | null>();

  if (!document) {
    return { status: "not_found" };
  }

  if (!isDocumentOwner(actorId, document)) {
    return { status: "forbidden" };
  }

  if (!Types.ObjectId.isValid(targetUserId)) {
    return { status: "bad_request", message: "Invalid user id" };
  }

  if (String(document.ownerId) === targetUserId || actorId === targetUserId) {
    return {
      status: "bad_request",
      message: "You cannot share a document with its owner",
    };
  }

  const targetUser = await User.findById(targetUserId).lean<LeanUser | null>();

  if (!targetUser) {
    return { status: "user_not_found" };
  }

  const existing = await DocumentShare.findOne({
    documentId: document._id,
    userId: targetUserId,
  }).lean<LeanShare | null>();

  if (existing) {
    return { status: "conflict" };
  }

  try {
    const share = await DocumentShare.create({
      documentId: document._id,
      userId: new Types.ObjectId(targetUserId),
      role,
    });

    return {
      status: "ok",
      collaborator: toCollaborator(
        targetUser,
        share.role,
        share.createdAt.toISOString(),
      ),
    };
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      return { status: "conflict" };
    }
    throw error;
  }
}

interface UpdateShareRoleInput {
  documentId: string;
  actorId: string;
  targetUserId: string;
  role: ShareRole;
}

export async function updateShareRole({
  documentId,
  actorId,
  targetUserId,
  role,
}: UpdateShareRoleInput): Promise<ShareMutationResult> {
  await connectToDatabase();

  const document = await Document.findById(documentId).lean<LeanDocument | null>();

  if (!document) {
    return { status: "not_found" };
  }

  if (!isDocumentOwner(actorId, document)) {
    return { status: "forbidden" };
  }

  if (String(document.ownerId) === targetUserId) {
    return {
      status: "bad_request",
      message: "The owner's access cannot be changed",
    };
  }

  const share = await DocumentShare.findOneAndUpdate(
    { documentId: document._id, userId: targetUserId },
    { role },
    { new: true },
  ).lean<LeanShare | null>();

  if (!share) {
    return { status: "not_found" };
  }

  const targetUser = await User.findById(targetUserId).lean<LeanUser | null>();

  if (!targetUser) {
    return { status: "not_found" };
  }

  return {
    status: "ok",
    collaborator: toCollaborator(
      targetUser,
      share.role,
      share.createdAt.toISOString(),
    ),
  };
}

interface RevokeAccessInput {
  documentId: string;
  actorId: string;
  targetUserId: string;
}

export async function revokeAccess({
  documentId,
  actorId,
  targetUserId,
}: RevokeAccessInput): Promise<ShareDeleteResult> {
  await connectToDatabase();

  const document = await Document.findById(documentId).lean<LeanDocument | null>();

  if (!document) {
    return { status: "not_found" };
  }

  if (!isDocumentOwner(actorId, document)) {
    return { status: "forbidden" };
  }

  if (String(document.ownerId) === targetUserId) {
    return {
      status: "bad_request",
      message: "The owner's access cannot be revoked",
    };
  }

  const deleted = await DocumentShare.findOneAndDelete({
    documentId: document._id,
    userId: targetUserId,
  }).lean<LeanShare | null>();

  if (!deleted) {
    return { status: "not_found" };
  }

  return { status: "ok" };
}
