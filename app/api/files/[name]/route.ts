import { readFile } from "node:fs/promises";
import path from "node:path";
import { ensureSchema, getDb, UPLOAD_DIR } from "@/db/client";
import { files } from "@/db/schema";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

const CONTENT_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

type Params = { params: Promise<{ name: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { name } = await params;
  if (!/^[a-zA-Z0-9-]+\.(png|jpg|webp|gif)$/.test(name)) {
    return new Response("Not found", { status: 404 });
  }
  const ext = name.split(".").pop() ?? "";
  const headers = {
    "Content-Type": CONTENT_TYPES[ext] ?? "application/octet-stream",
    "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
  };

  try {
    await ensureSchema();
    const row = await getDb().select().from(files).where(eq(files.name, name)).get();
    if (row) {
      return new Response(Buffer.from(row.data, "base64"), { headers });
    }
  } catch {
    // fall through to legacy disk lookup
  }

  try {
    const file = await readFile(path.join(UPLOAD_DIR, name));
    return new Response(new Uint8Array(file), { headers });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
