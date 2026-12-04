import { writeFile } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR, newId } from "@/db/client";
import { badRequest, ok } from "@/lib/http";

export const runtime = "nodejs";

const ALLOWED: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

const MAX_BYTES = 15 * 1024 * 1024;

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
  if (file.size > MAX_BYTES) return badRequest("Images must be 15 MB or smaller");
  const ext = ALLOWED[file.type];
  if (!ext) return badRequest("Only PNG, JPG, WEBP and GIF images are supported");

  const filename = `${newId()}.${ext}`;
  const bytes = new Uint8Array(await file.arrayBuffer());
  await writeFile(path.join(UPLOAD_DIR, filename), bytes);
  return ok({ url: `/api/files/${filename}`, name: file.name, size: file.size }, { status: 201 });
}
