import { and, eq, or } from "drizzle-orm";
import { ensureSchema, getDb, nowIso } from "@/db/client";
import { aiMessages, boards, connections, elements } from "@/db/schema";
import { getBoardBundle } from "@/lib/data";
import { notFound, ok, parseJson } from "@/lib/http";
import { boardUpdateSchema } from "@/lib/schemas";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const bundle = await getBoardBundle(id);
  if (!bundle) return notFound("Board not found");
  return ok(bundle);
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const parsed = await parseJson(request, boardUpdateSchema);
  if (!parsed.success) return parsed.response;
  await ensureSchema();
  const db = getDb();
  const existing = await db.select().from(boards).where(eq(boards.id, id)).get();
  if (!existing) return notFound("Board not found");
  const update: Record<string, unknown> = { updatedAt: nowIso() };
  for (const key of ["title", "description", "kind", "projectId"] as const) {
    if (parsed.data[key] !== undefined) update[key] = parsed.data[key];
  }
  await db.update(boards).set(update).where(eq(boards.id, id)).run();
  const board = await db.select().from(boards).where(eq(boards.id, id)).get();
  return ok({ board });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  await ensureSchema();
  const db = getDb();
  const existing = await db.select().from(boards).where(eq(boards.id, id)).get();
  if (!existing) return notFound("Board not found");
  await db.transaction(async (tx) => {
    await tx.delete(elements).where(eq(elements.boardId, id)).run();
    await tx.delete(aiMessages).where(eq(aiMessages.boardId, id)).run();
    await tx.delete(connections)
      .where(
        or(
          and(eq(connections.fromType, "board"), eq(connections.fromId, id)),
          and(eq(connections.toType, "board"), eq(connections.toId, id)),
        ),
      )
      .run();
    await tx.delete(boards).where(eq(boards.id, id)).run();
  });
  return ok({ deleted: true });
}
