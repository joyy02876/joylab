import { NextResponse } from "next/server";
import type { ZodType } from "zod";

export function ok(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function badRequest(message: string, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status: 400 });
}

export function notFound(message = "Not found") {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function serverError(message = "Something went wrong") {
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function parseJson<T>(request: Request, schema: ZodType<T>): Promise<
  { success: true; data: T } | { success: false; response: NextResponse }
> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { success: false, response: badRequest("Request body must be valid JSON") };
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    return {
      success: false,
      response: badRequest(
        result.error.issues[0]?.message ?? "Invalid input",
        result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      ),
    };
  }
  return { success: true, data: result.data };
}
