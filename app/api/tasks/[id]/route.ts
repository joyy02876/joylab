import { eq } from "drizzle-orm";
import { ensureSchema, getDb, nowIso } from "@/db/client";
import { tasks } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { notFound, ok, parseJson } from "@/lib/http";
import { taskUpdateSchema } from "@/lib/schemas";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const parsed = await parseJson(request, taskUpdateSchema);
  if (!parsed.success) return parsed.response;
  await ensureSchema();
  const db = getDb();
  const existing = await db.select().from(tasks).where(eq(tasks.id, id)).get();
  if (!existing) return notFound("Task not found");

  const update: Record<string, unknown> = { updatedAt: nowIso() };
  for (const key of ["title", "notes", "projectId", "status", "priority", "dueDate"] as const) {
    if (parsed.data[key] !== undefined) update[key] = parsed.data[key];
  }
  if (parsed.data.status && parsed.data.status !== existing.status) {
    update.completedAt = parsed.data.status === "done" ? nowIso() : null;
    await logActivity({
      projectId: existing.projectId,
      type: parsed.data.status === "done" ? "task.completed" : "task.updated",
      summary:
        parsed.data.status === "done"
          ? `Completed task “${existing.title}”`
          : `Moved task “${existing.title}” to ${parsed.data.status}`,
    });
  }
  await db.update(tasks).set(update).where(eq(tasks.id, id)).run();
  const task = await db.select().from(tasks).where(eq(tasks.id, id)).get();
  return ok({ task });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  await ensureSchema();
  const db = getDb();
  const existing = await db.select().from(tasks).where(eq(tasks.id, id)).get();
  if (!existing) return notFound("Task not found");
  await db.delete(tasks).where(eq(tasks.id, id)).run();
  return ok({ deleted: true });
}
