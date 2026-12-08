import { jsonError, logServerError } from "@/lib/api/http";
import { listDemoUsers } from "@/lib/services/users";

export async function GET() {
  try {
    const users = await listDemoUsers();
    return Response.json({ users });
  } catch (error) {
    logServerError("GET /api/auth/users", error);
    return jsonError("Unable to load demo users", 500);
  }
}
