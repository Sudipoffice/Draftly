import { jsonError, logServerError, readJson } from "@/lib/api/http";
import { getCurrentUser } from "@/lib/auth/current-user";
import { grantAccess, listCollaborators } from "@/lib/services/shares";
import {
  documentIdSchema,
  grantShareSchema,
} from "@/lib/validation/schemas";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  const { id } = await params;
  const idResult = documentIdSchema.safeParse(id);

  if (!idResult.success) {
    return jsonError("Invalid document id", 400);
  }

  try {
    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Not authenticated", 401);
    }

    const result = await listCollaborators(idResult.data, user.id);

    if (result.status === "not_found") {
      return jsonError("Document not found", 404);
    }

    if (result.status === "forbidden") {
      return jsonError("Only the owner can manage sharing", 403);
    }

    return Response.json({
      owner: result.owner,
      collaborators: result.collaborators,
    });
  } catch (error) {
    logServerError("GET /api/documents/[id]/shares", error);
    return jsonError("Unable to load collaborators", 500);
  }
}

export async function POST(request: Request, { params }: RouteParams) {
  const { id } = await params;
  const idResult = documentIdSchema.safeParse(id);

  if (!idResult.success) {
    return jsonError("Invalid document id", 400);
  }

  try {
    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Not authenticated", 401);
    }

    const body = await readJson(request);
    const parsed = grantShareSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message ?? "Invalid share request",
        400,
      );
    }

    const result = await grantAccess({
      documentId: idResult.data,
      actorId: user.id,
      targetUserId: parsed.data.userId,
      role: parsed.data.role,
    });

    if (result.status === "not_found") {
      return jsonError("Document not found", 404);
    }

    if (result.status === "forbidden") {
      return jsonError("Only the owner can manage sharing", 403);
    }

    if (result.status === "bad_request") {
      return jsonError(result.message, 400);
    }

    if (result.status === "user_not_found") {
      return jsonError("User not found", 404);
    }

    if (result.status === "conflict") {
      return jsonError("This user already has access", 409);
    }

    return Response.json(
      { collaborator: result.collaborator },
      { status: 201 },
    );
  } catch (error) {
    logServerError("POST /api/documents/[id]/shares", error);
    return jsonError("Unable to share document", 500);
  }
}
