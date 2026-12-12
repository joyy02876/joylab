import { eq } from "drizzle-orm";
import { ensureSchema, getDb, newId, nowIso } from "@/db/client";
import { projects, tasks } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { listTasks } from "@/lib/data";
import { badRequest, ok, parseJson, serverError } from "@/lib/http";
import { taskCreateSchema } from "@/lib/schemas";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  try {
    const tasksList = await listTasks({
      status: searchParams.get("status") ?? undefined,
      projectId: searchParams.get("projectId") ?? undefined,
    });
    return ok({ tasks: tasksList });
  } catch {
    return serverError("Could not load tasks");
  }
}

export async function POST(request: Request) {
  const parsed = await parseJson(request, taskCreateSchema);
  if (!parsed.success) return parsed.response;
  const input = parsed.data;
  await ensureSchema();
  const db = getDb();
  if (input.projectId) {
    const project = await db.select().from(projects).where(eq(projects.id, input.projectId)).get();
    if (!project) return badRequest("The selected project does not exist");
  }
  const now = nowIso();
  const task = {
    id: newId(),
    projectId: input.projectId ?? null,
    title: input.title,
    notes: input.notes ?? "",
    status: input.status ?? "todo",
    priority: input.priority ?? "normal",
    dueDate: input.dueDate ?? null,
    completedAt: input.status === "done" ? now : null,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(tasks).values(task).run();
  await logActivity({
    projectId: task.projectId,
    type: "task.created",
    summary: `Added task “${task.title}”`,
  });
  return ok({ task }, { status: 201 });
}
