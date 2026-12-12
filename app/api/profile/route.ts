import { setSetting } from "@/lib/data";
import { getProfile } from "@/lib/profile";
import { ok, parseJson } from "@/lib/http";
import { profileSchema } from "@/lib/schemas";

export async function GET() {
  return ok({ profile: await getProfile() });
}

export async function PATCH(request: Request) {
  const parsed = await parseJson(request, profileSchema);
  if (!parsed.success) return parsed.response;
  const { name, role, onboarded } = parsed.data;
  if (name !== undefined) setSetting("profileName", name);
  if (role !== undefined) setSetting("profileRole", role);
  if (onboarded !== undefined) setSetting("onboarded", onboarded ? "1" : "0");
  return ok({ profile: await getProfile() });
}
