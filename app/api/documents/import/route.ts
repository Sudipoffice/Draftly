import { jsonError, logServerError, readJson } from "@/lib/api/http";
import { getCurrentUser } from "@/lib/auth/current-user";
import { titleFromFileName, MAX_IMPORT_REQUEST_BYTES } from "@/lib/import/constants";
import { convertImportedFile } from "@/lib/import/convert";
import { validateImportContent } from "@/lib/import/validate";
import { createDocument } from "@/lib/services/documents";
import { importDocumentSchema } from "@/lib/validation/schemas";
import { MAX_TITLE_LENGTH } from "@/types";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Not authenticated", 401);
    }

    const declaredSize = Number(request.headers.get("content-length"));

    if (Number.isFinite(declaredSize) && declaredSize > MAX_IMPORT_REQUEST_BYTES) {
      return jsonError("File is too large (2 MB max)", 413);
    }

    const body = await readJson(request);
    const parsed = importDocumentSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message ?? "Invalid import request",
        400,
      );
    }

    const problem = validateImportContent(
      parsed.data.fileName,
      parsed.data.content,
    );

    if (problem) {
      return jsonError(problem.message, problem.status);
    }

    const content = convertImportedFile(
      parsed.data.fileName,
      parsed.data.content,
    );
    const title = titleFromFileName(parsed.data.fileName).slice(
      0,
      MAX_TITLE_LENGTH,
    );

    const document = await createDocument(user, title, content);
    return Response.json({ document }, { status: 201 });
  } catch (error) {
    logServerError("POST /api/documents/import", error);
    return jsonError("Unable to import document", 500);
  }
}
