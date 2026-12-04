import { getSetting, setSetting } from "@/lib/data";
import { ok, parseJson } from "@/lib/http";
import { settingsSchema } from "@/lib/schemas";

export async function GET() {
  return ok({ workspaceName: getSetting("workspaceName", "JOY LAB Studio") });
}

export async function PATCH(request: Request) {
  const parsed = await parseJson(request, settingsSchema);
  if (!parsed.success) return parsed.response;
  setSetting("workspaceName", parsed.data.workspaceName);
  return ok({ workspaceName: parsed.data.workspaceName });
}
