import { eq } from "drizzle-orm";
import { ensureSchema, getDb, nowIso } from "@/db/client";
import { clients, projects } from "@/db/schema";
import { notFound, ok, parseJson } from "@/lib/http";
import { clientUpdateSchema } from "@/lib/schemas";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const parsed = await parseJson(request, clientUpdateSchema);
  if (!parsed.success) return parsed.response;
  await ensureSchema();
  const db = getDb();
  const existing = await db.select().from(clients).where(eq(clients.id, id)).get();
  if (!existing) return notFound("Client not found");
  const update: Record<string, unknown> = { updatedAt: nowIso() };
  for (const key of ["name", "company", "email", "phone", "notes"] as const) {
    if (parsed.data[key] !== undefined) update[key] = parsed.data[key];
  }
  await db.update(clients).set(update).where(eq(clients.id, id)).run();
  const client = await db.select().from(clients).where(eq(clients.id, id)).get();
  return ok({ client });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  await ensureSchema();
  const db = getDb();
  const existing = await db.select().from(clients).where(eq(clients.id, id)).get();
  if (!existing) return notFound("Client not found");
  await db.transaction(async (tx) => {
    await tx.update(projects).set({ clientId: null, updatedAt: nowIso() }).where(eq(projects.clientId, id)).run();
    await tx.delete(clients).where(eq(clients.id, id)).run();
  });
  return ok({ deleted: true });
}
