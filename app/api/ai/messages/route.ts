import { listAiMessages } from "@/lib/data";
import { ok } from "@/lib/http";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId") ?? null;
  const boardId = searchParams.get("boardId") ?? null;
  return ok({ messages: await listAiMessages(projectId, boardId) });
}
