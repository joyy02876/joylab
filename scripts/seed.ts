import { sql } from "drizzle-orm";
import { ensureSchema, getDb } from "@/db/client";
import { projects } from "@/db/schema";
import { seedExampleWorkspace } from "@/lib/seed";

await ensureSchema();
const db = getDb();
const count = Number((await db.select({ c: sql<number>`count(*)` }).from(projects).get())?.c ?? 0);
if (count > 0) {
  console.log("Workspace already has projects — skipping example data.");
  process.exit(0);
}

await seedExampleWorkspace();
console.log("Example workspace seeded.");
