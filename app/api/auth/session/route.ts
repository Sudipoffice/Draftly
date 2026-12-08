import { jsonError, logServerError, readJson } from "@/lib/api/http";
import { getCurrentUser } from "@/lib/auth/current-user";
import { clearSession, createSession } from "@/lib/auth/session";
import { ensureDemoUsersSeeded } from "@/lib/db/seed";
import { findUserById } from "@/lib/services/users";
import { loginSchema } from "@/lib/validation/schemas";

export async function GET() {
  try {
    const user = await getCurrentUser();
    return Response.json({ user });
  } catch (error) {
    logServerError("GET /api/auth/session", error);
    return jsonError("Unable to load the current session", 500);
  }
}

export async function POST(request: Request) {
  const body = await readJson(request);
  const parsed = loginSchema.safeParse(body);

  if (!parsed.success) {
    return jsonError("Invalid sign-in request", 400);
  }

  try {
    await ensureDemoUsersSeeded();
    const user = await findUserById(parsed.data.userId);

    if (!user) {
      return jsonError("Demo user not found", 404);
    }

    await createSession(user.id);
    return Response.json({ user });
  } catch (error) {
    logServerError("POST /api/auth/session", error);
    return jsonError("Unable to sign in", 500);
  }
}

export async function DELETE() {
  try {
    await clearSession();
    return Response.json({ ok: true });
  } catch (error) {
    logServerError("DELETE /api/auth/session", error);
    return jsonError("Unable to sign out", 500);
  }
}
