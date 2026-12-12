import { desc, eq } from "drizzle-orm";
import { ensureSchema, getDb } from "@/db/client";
import { activities, projects } from "@/db/schema";
import { ok, serverError } from "@/lib/http";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");
  const limit = Math.min(Number(searchParams.get("limit") ?? 30) || 30, 100);
  try {
    await ensureSchema();
    const rows = await getDb()
      .select({
        id: activities.id,
        projectId: activities.projectId,
        boardId: activities.boardId,
        type: activities.type,
        summary: activities.summary,
        createdAt: activities.createdAt,
        projectTitle: projects.title,
      })
      .from(activities)
      .leftJoin(projects, eq(activities.projectId, projects.id))
      .where(projectId ? eq(activities.projectId, projectId) : undefined)
      .orderBy(desc(activities.createdAt))
      .limit(limit)
      .all();
    return ok({ activities: rows });
  } catch {
    return serverError("Could not load activity");
  }
}
