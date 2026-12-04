import { readFile } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "@/db/client";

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
  try {
    const file = await readFile(path.join(UPLOAD_DIR, name));
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": CONTENT_TYPES[ext] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
