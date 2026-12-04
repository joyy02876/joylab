import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { projects } from "@/db/schema";
import { seedExampleWorkspace } from "@/lib/seed";

export async function POST() {
  const db = getDb();
  const count = Number(db.select({ c: sql<number>`count(*)` }).from(projects).get()?.c ?? 0);
  if (count > 0) {
    return Response.json(
      { error: "The workspace already has projects. Example data only loads into an empty workspace." },
      { status: 409 },
    );
  }
  const summary = seedExampleWorkspace();
  return Response.json({ seeded: true, ...summary }, { status: 201 });
}
