import { analyzeBoardLocally } from "@/lib/ai";
import { badRequest, notFound, ok } from "@/lib/http";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Expected a JSON body with a boardId");
  }
  const boardId =
    body && typeof body === "object" && "boardId" in body && typeof (body as { boardId: unknown }).boardId === "string"
      ? (body as { boardId: string }).boardId
      : null;
  if (!boardId) return badRequest("boardId is required");
  const result = await analyzeBoardLocally(boardId);
  if (!result) return notFound("Board not found");
  return ok(result);
}
