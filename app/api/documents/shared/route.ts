import { connection } from "next/server";

import { jsonError, logServerError } from "@/lib/api/http";
import { getCurrentUser } from "@/lib/auth/current-user";
import { listSharedDocuments } from "@/lib/services/documents";

export async function GET() {
  await connection();

  try {
    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Not authenticated", 401);
    }

    const documents = await listSharedDocuments(user);
    return Response.json({ documents });
  } catch (error) {
    logServerError("GET /api/documents/shared", error);
    return jsonError("Unable to load shared documents", 500);
  }
}
