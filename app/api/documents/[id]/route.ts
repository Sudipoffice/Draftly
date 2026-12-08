import { jsonError, logServerError, readJson } from "@/lib/api/http";
import { getCurrentUser } from "@/lib/auth/current-user";
import {
  deleteDocumentForUser,
  getDocumentForUser,
  updateDocumentForUser,
} from "@/lib/services/documents";
import {
  documentIdSchema,
  updateDocumentSchema,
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

    const result = await getDocumentForUser(idResult.data, user);

    if (result.status === "not_found") {
      return jsonError("Document not found", 404);
    }

    if (result.status === "forbidden") {
      return jsonError("You do not have access to this document", 403);
    }

    return Response.json({ document: result.document });
  } catch (error) {
    logServerError("GET /api/documents/[id]", error);
    return jsonError("Unable to load document", 500);
  }
}

export async function PATCH(request: Request, { params }: RouteParams) {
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
    const parsed = updateDocumentSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message ?? "Invalid document update",
        400,
      );
    }

    const result = await updateDocumentForUser({
      documentId: idResult.data,
      user,
      title: parsed.data.title,
      content: parsed.data.content,
    });

    if (result.status === "not_found") {
      return jsonError("Document not found", 404);
    }

    if (result.status === "forbidden") {
      return jsonError("You do not have access to this document", 403);
    }

    return Response.json({ document: result.document });
  } catch (error) {
    logServerError("PATCH /api/documents/[id]", error);
    return jsonError("Unable to update document", 500);
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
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

    const result = await deleteDocumentForUser(idResult.data, user);

    if (result.status === "not_found") {
      return jsonError("Document not found", 404);
    }

    if (result.status === "forbidden") {
      return jsonError("Only the owner can delete this document", 403);
    }

    return Response.json({ ok: true });
  } catch (error) {
    logServerError("DELETE /api/documents/[id]", error);
    return jsonError("Unable to delete document", 500);
  }
}
