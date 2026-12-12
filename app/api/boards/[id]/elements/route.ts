import { eq } from "drizzle-orm";
import { ensureSchema, getDb, nowIso } from "@/db/client";
import { boards, elements } from "@/db/schema";
import { badRequest, notFound, ok, parseJson } from "@/lib/http";
import { elementsSyncSchema } from "@/lib/schemas";

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  const { id } = await params;
  const parsed = await parseJson(request, elementsSyncSchema);
  if (!parsed.success) return parsed.response;
  await ensureSchema();
  const db = getDb();
  const board = await db.select().from(boards).where(eq(boards.id, id)).get();
  if (!board) return notFound("Board not found");

  const now = nowIso();
  const rows = parsed.data.elements.map((el) => {
    const content = JSON.stringify(el.content ?? {});
    if (content.length > 20000) {
      throw new Error("An element's content is too large");
    }
    return {
      id: el.id,
      boardId: id,
      type: el.type,
      x: el.x,
      y: el.y,
      width: el.width,
      height: el.height,
      rotation: el.rotation ?? 0,
      zIndex: el.zIndex ?? 0,
      content,
      createdAt: now,
      updatedAt: now,
    };
  });

  try {
    await db.transaction(async (tx) => {
      await tx.delete(elements).where(eq(elements.boardId, id)).run();
      if (rows.length > 0) await tx.insert(elements).values(rows).run();
      await tx.update(boards).set({ updatedAt: now }).where(eq(boards.id, id)).run();
    });
  } catch {
    return badRequest("Could not save the board");
  }

  return ok({ saved: rows.length, savedAt: now });
}
