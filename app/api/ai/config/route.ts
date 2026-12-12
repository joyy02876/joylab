import { NextResponse } from "next/server";
import { AiConnectError, getAiConfig, testAiConnection } from "@/lib/ai";
import { getSetting, setSetting } from "@/lib/data";
import { ok, parseJson } from "@/lib/http";
import { aiConnectSchema } from "@/lib/schemas";

export const maxDuration = 60;

function envKeyManaged(): boolean {
  return Boolean(
    (process.env.GEMINI_API_KEY ?? "").trim() ||
      (process.env.AI_API_KEY ?? "").trim() ||
      (process.env.OPENAI_API_KEY ?? "").trim(),
  );
}

export async function GET() {
  return ok({ config: await getAiConfig(), envManaged: envKeyManaged() });
}

export async function POST(request: Request) {
  if (envKeyManaged()) {
    return NextResponse.json(
      {
        error: "A key is already supplied by the server environment. Remove GEMINI_API_KEY / AI_API_KEY from .env.local to manage it here.",
        code: "env_managed",
      },
      { status: 409 },
    );
  }

  const parsed = await parseJson(request, aiConnectSchema);
  if (!parsed.success) return parsed.response;

  try {
    const result = await testAiConnection(parsed.data.apiKey, parsed.data.model);
    await setSetting("aiApiKey", parsed.data.apiKey);
    await setSetting("aiModel", result.model);
    await setSetting("aiProvider", "gemini");
    return NextResponse.json({ config: await getAiConfig() }, { status: 201 });
  } catch (err) {
    if (err instanceof AiConnectError) {
      return NextResponse.json({ error: err.message, code: "connect_failed" }, { status: 400 });
    }
    throw err;
  }
}

export async function PATCH() {
  const config = await getAiConfig();
  if (!config.configured) {
    return NextResponse.json({ error: "No model is connected yet", code: "not_configured" }, { status: 400 });
  }
  if (config.source === "env") {
    return ok({ ok: true, model: config.model, tested: false });
  }
  try {
    const result = await testAiConnection(await getSetting("aiApiKey", ""), config.model);
    await setSetting("aiModel", result.model);
    return ok({ ok: true, model: result.model, tested: true });
  } catch (err) {
    if (err instanceof AiConnectError) {
      return NextResponse.json({ error: err.message, code: "connect_failed" }, { status: 400 });
    }
    throw err;
  }
}

export async function DELETE() {
  if (envKeyManaged()) {
    return NextResponse.json(
      {
        error: "This key comes from the server environment. Remove GEMINI_API_KEY / AI_API_KEY from .env.local and restart to disconnect.",
        code: "env_managed",
      },
      { status: 409 },
    );
  }
  await setSetting("aiApiKey", "");
  await setSetting("aiModel", "");
  return ok({ config: await getAiConfig() });
}
