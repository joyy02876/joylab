import { ensureSchema, getDb, newId, nowIso } from "@/db/client";
import { clients } from "@/db/schema";
import { listClients } from "@/lib/data";
import { ok, parseJson, serverError } from "@/lib/http";
import { clientCreateSchema } from "@/lib/schemas";

export async function GET() {
  try {
    return ok({ clients: await listClients() });
  } catch {
    return serverError("Could not load clients");
  }
}

export async function POST(request: Request) {
  const parsed = await parseJson(request, clientCreateSchema);
  if (!parsed.success) return parsed.response;
  const input = parsed.data;
  const now = nowIso();
  const client = {
    id: newId(),
    name: input.name,
    company: input.company ?? "",
    email: input.email ?? "",
    phone: input.phone ?? "",
    notes: input.notes ?? "",
    createdAt: now,
    updatedAt: now,
  };
  await ensureSchema();
  await getDb().insert(clients).values(client).run();
  return ok({ client }, { status: 201 });
}
