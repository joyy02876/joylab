import { and, eq, inArray, or } from "drizzle-orm";
import { ensureSchema, getDb, nowIso } from "@/db/client";
import { activities, aiMessages, boards, connections, elements, projects, tasks } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { getProjectBundle } from "@/lib/data";
import { badRequest, notFound, ok, parseJson, serverError } from "@/lib/http";
import { projectUpdateSchema } from "@/lib/schemas";
import { statusLabel } from "@/lib/constants";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const bundle = await getProjectBundle(id);
  if (!bundle) return notFound("Project not found");
  return ok(bundle);
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const parsed = await parseJson(request, projectUpdateSchema);
  if (!parsed.success) return parsed.response;
  await ensureSchema();
  const db = getDb();
  const existing = await db.select().from(projects).where(eq(projects.id, id)).get();
  if (!existing) return notFound("Project not found");

  const input = parsed.data;
  const update: Record<string, unknown> = { updatedAt: nowIso() };
  for (const key of ["title", "description", "objective", "brief", "status", "type", "clientId", "coverColor", "startDate", "dueDate"] as const) {
    if (input[key] !== undefined) update[key] = input[key];
  }
  if (input.status !== undefined && input.status !== existing.status) {
    if (input.status === "completed") {
      update.completedAt = nowIso();
      await logActivity({ projectId: id, type: "project.completed", summary: `Completed “${existing.title}”` });
    } else {
      update.completedAt = null;
      await logActivity({
        projectId: id,
        type: "project.status",
        summary: `Moved “${existing.title}” to ${statusLabel(input.status)}`,
      });
    }
  } else if (Object.keys(update).length > 1) {
    await logActivity({ projectId: id, type: "project.updated", summary: `Updated project details` });
  }

  await db.update(projects).set(update).where(eq(projects.id, id)).run();
  const project = await db.select().from(projects).where(eq(projects.id, id)).get();
  return ok({ project });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  await ensureSchema();
  const db = getDb();
  const existing = await db.select().from(projects).where(eq(projects.id, id)).get();
  if (!existing) return notFound("Project not found");

  const boardIds = (
    await db.select({ id: boards.id }).from(boards).where(eq(boards.projectId, id)).all()
  ).map((b) => b.id);
  const taskIds = (
    await db.select({ id: tasks.id }).from(tasks).where(eq(tasks.projectId, id)).all()
  ).map((t) => t.id);

  await db.transaction(async (tx) => {
    if (boardIds.length > 0) {
      await tx.delete(elements).where(inArray(elements.boardId, boardIds)).run();
      await tx.delete(aiMessages).where(inArray(aiMessages.boardId, boardIds)).run();
    }
    if (taskIds.length > 0) {
      await tx.delete(connections)
        .where(
          or(
            ...taskIds.flatMap((taskId) => [
              and(eq(connections.fromType, "task"), eq(connections.fromId, taskId)),
              and(eq(connections.toType, "task"), eq(connections.toId, taskId)),
            ]),
          ),
        )
        .run();
    }
    if (boardIds.length > 0) {
      await tx.delete(connections)
        .where(
          or(
            ...boardIds.flatMap((boardId) => [
              and(eq(connections.fromType, "board"), eq(connections.fromId, boardId)),
              and(eq(connections.toType, "board"), eq(connections.toId, boardId)),
            ]),
          ),
        )
        .run();
    }
    await tx.delete(connections)
      .where(
        or(
          and(eq(connections.fromType, "project"), eq(connections.fromId, id)),
          and(eq(connections.toType, "project"), eq(connections.toId, id)),
        ),
      )
      .run();
    await tx.delete(aiMessages).where(eq(aiMessages.projectId, id)).run();
    await tx.delete(activities).where(eq(activities.projectId, id)).run();
    await tx.delete(tasks).where(eq(tasks.projectId, id)).run();
    await tx.delete(boards).where(eq(boards.projectId, id)).run();
    await tx.delete(projects).where(eq(projects.id, id)).run();
  });

  return ok({ deleted: true });
}
