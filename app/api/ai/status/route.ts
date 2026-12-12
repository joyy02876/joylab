import { AI_MODES, getAiConfig } from "@/lib/ai";
import { ok } from "@/lib/http";

export async function GET() {
  return ok({ config: await getAiConfig(), modes: AI_MODES });
}
