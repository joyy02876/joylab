import { eq } from "drizzle-orm";
import { ensureSchema, getDb, newId, nowIso } from "@/db/client";
import { boards, projects } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { listBoards } from "@/lib/data";
import { badRequest, ok, parseJson, serverError } from "@/lib/http";
import { boardCreateSchema } from "@/lib/schemas";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId") ?? undefined;
  try {
    return ok({ boards: await listBoards(projectId) });
  } catch {
    return serverError("Could not load boards");
  }
}

export async function POST(request: Request) {
  const parsed = await parseJson(request, boardCreateSchema);
  if (!parsed.success) return parsed.response;
  const input = parsed.data;
  await ensureSchema();
  const db = getDb();
  if (input.projectId) {
    const project = await db.select().from(projects).where(eq(projects.id, input.projectId)).get();
    if (!project) return badRequest("The selected project does not exist");
  }
  const now = nowIso();
  const board = {
    id: newId(),
    projectId: input.projectId ?? null,
    title: input.title,
    description: input.description ?? "",
    kind: input.kind ?? "freeform",
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(boards).values(board).run();
  await logActivity({
    projectId: board.projectId,
    boardId: board.id,
    type: "board.created",
    summary: `Created board “${board.title}”`,
  });
  return ok({ board }, { status: 201 });
}
