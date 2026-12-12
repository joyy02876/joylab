import { ensureSchema, getDb, newId, nowIso } from "@/db/client";
import { activities } from "@/db/schema";

export async function logActivity(input: {
  projectId?: string | null;
  boardId?: string | null;
  type: string;
  summary: string;
  at?: string;
}) {
  await ensureSchema();
  await getDb()
    .insert(activities)
    .values({
      id: newId(),
      projectId: input.projectId ?? null,
      boardId: input.boardId ?? null,
      type: input.type,
      summary: input.summary,
      createdAt: input.at ?? nowIso(),
    })
    .run();
}
