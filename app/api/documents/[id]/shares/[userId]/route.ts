import { jsonError, logServerError, readJson } from "@/lib/api/http";
import { getCurrentUser } from "@/lib/auth/current-user";
import { revokeAccess, updateShareRole } from "@/lib/services/shares";
import {
  documentIdSchema,
  updateShareSchema,
  userIdSchema,
} from "@/lib/validation/schemas";

type RouteParams = { params: Promise<{ id: string; userId: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  const { id, userId } = await params;
  const idResult = documentIdSchema.safeParse(id);
  const userResult = userIdSchema.safeParse(userId);

  if (!idResult.success || !userResult.success) {
    return jsonError("Invalid document or user id", 400);
  }

  try {
    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Not authenticated", 401);
    }

    const body = await readJson(request);
    const parsed = updateShareSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message ?? "Invalid role update",
        400,
      );
    }

    const result = await updateShareRole({
      documentId: idResult.data,
      actorId: user.id,
      targetUserId: userResult.data,
      role: parsed.data.role,
    });

    if (result.status === "not_found") {
      return jsonError("Share not found", 404);
    }

    if (result.status === "forbidden") {
      return jsonError("Only the owner can manage sharing", 403);
    }

    if (result.status === "bad_request") {
      return jsonError(result.message, 400);
    }

    if (result.status === "conflict") {
      return jsonError("This user already has access", 409);
    }

    if (result.status === "user_not_found") {
      return jsonError("User not found", 404);
    }

    return Response.json({ collaborator: result.collaborator });
  } catch (error) {
    logServerError("PATCH /api/documents/[id]/shares/[userId]", error);
    return jsonError("Unable to update share", 500);
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const { id, userId } = await params;
  const idResult = documentIdSchema.safeParse(id);
  const userResult = userIdSchema.safeParse(userId);

  if (!idResult.success || !userResult.success) {
    return jsonError("Invalid document or user id", 400);
  }

  try {
    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Not authenticated", 401);
    }

    const result = await revokeAccess({
      documentId: idResult.data,
      actorId: user.id,
      targetUserId: userResult.data,
    });

    if (result.status === "not_found") {
      return jsonError("Share not found", 404);
    }

    if (result.status === "forbidden") {
      return jsonError("Only the owner can manage sharing", 403);
    }

    if (result.status === "bad_request") {
      return jsonError(result.message, 400);
    }

    return Response.json({ ok: true });
  } catch (error) {
    logServerError("DELETE /api/documents/[id]/shares/[userId]", error);
    return jsonError("Unable to revoke access", 500);
  }
}
