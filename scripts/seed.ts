import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { projects } from "@/db/schema";
import { seedExampleWorkspace } from "@/lib/seed";

const db = getDb();
const count = Number(db.select({ c: sql<number>`count(*)` }).from(projects).get()?.c ?? 0);
if (count > 0) {
  console.log("Workspace already has projects — skipping example data.");
  process.exit(0);
}

seedExampleWorkspace();
console.log("Example workspace seeded.");
