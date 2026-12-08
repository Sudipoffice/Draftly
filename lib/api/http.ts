export function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

export function logServerError(context: string, error: unknown): void {
  console.error(`[draftly] ${context}`, error);
}
