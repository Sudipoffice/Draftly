import { jsonError, logServerError, readJson } from "@/lib/api/http";
import { getCurrentUser } from "@/lib/auth/current-user";
import {
  createDocument,
  listOwnedDocuments,
} from "@/lib/services/documents";
import { createDocumentSchema } from "@/lib/validation/schemas";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Not authenticated", 401);
    }

    const documents = await listOwnedDocuments(user);
    return Response.json({ documents });
  } catch (error) {
    logServerError("GET /api/documents", error);
    return jsonError("Unable to load documents", 500);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Not authenticated", 401);
    }

    const body = await readJson(request);
    const parsed = createDocumentSchema.safeParse(body ?? {});

    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message ?? "Invalid document",
        400,
      );
    }

    const document = await createDocument(user, parsed.data.title);
    return Response.json({ document }, { status: 201 });
  } catch (error) {
    logServerError("POST /api/documents", error);
    return jsonError("Unable to create document", 500);
  }
}
