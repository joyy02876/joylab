import { searchAll } from "@/lib/data";
import { ok, serverError } from "@/lib/http";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  if (q.length === 0) {
    return ok({ projects: [], boards: [], tasks: [], clients: [], elements: [] });
  }
  try {
    return ok(await searchAll(q.slice(0, 120)));
  } catch {
    return serverError("Search failed");
  }
}
