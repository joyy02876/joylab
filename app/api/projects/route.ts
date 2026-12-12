import { eq } from "drizzle-orm";
import { ensureSchema, getDb, newId, nowIso } from "@/db/client";
import { clients, projects } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { listProjects } from "@/lib/data";
import { badRequest, ok, parseJson, serverError } from "@/lib/http";
import { projectCreateSchema } from "@/lib/schemas";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  try {
    const list = await listProjects({
      q: searchParams.get("q") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      type: searchParams.get("type") ?? undefined,
    });
    return ok({ projects: list });
  } catch {
    return serverError("Could not load projects");
  }
}

export async function POST(request: Request) {
  const parsed = await parseJson(request, projectCreateSchema);
  if (!parsed.success) return parsed.response;
  const input = parsed.data;
  await ensureSchema();
  const db = getDb();
  if (input.clientId) {
    const client = await db.select().from(clients).where(eq(clients.id, input.clientId)).get();
    if (!client) return badRequest("The selected client does not exist");
  }
  const now = nowIso();
  const project = {
    id: newId(),
    title: input.title,
    description: input.description ?? "",
    objective: input.objective ?? "",
    brief: input.brief ?? "",
    status: input.status ?? "idea",
    type: input.type ?? "other",
    clientId: input.clientId ?? null,
    coverColor: input.coverColor ?? "#d9a75f",
    startDate: input.startDate ?? null,
    dueDate: input.dueDate ?? null,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(projects).values(project).run();
  await logActivity({ projectId: project.id, type: "project.created", summary: `Created project “${project.title}”` });
  return ok({ project }, { status: 201 });
}
