import { ensureSchema, getDb, newId, nowIso } from "@/db/client";
import { files } from "@/db/schema";
import { badRequest, ok } from "@/lib/http";

export const runtime = "nodejs";

const ALLOWED: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

// Serverless request bodies cap at 4.5 MB; base64 adds ~33%, so 3 MB is the safe raw limit.
const MAX_BYTES = 3 * 1024 * 1024;

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return badRequest("Expected a multipart upload");
  }
  const file = form.get("file");
  if (!(file instanceof File)) return badRequest("No file was provided");
  if (file.size === 0) return badRequest("The file is empty");
  if (file.size > MAX_BYTES) return badRequest("Images must be 3 MB or smaller");
  const ext = ALLOWED[file.type];
  if (!ext) return badRequest("Only PNG, JPG, WEBP and GIF images are supported");

  const filename = `${newId()}.${ext}`;
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  await ensureSchema();
  await getDb()
    .insert(files)
    .values({ name: filename, mime: file.type, size: file.size, data, createdAt: nowIso() })
    .run();
  return ok({ url: `/api/files/${filename}`, name: file.name, size: file.size }, { status: 201 });
}
