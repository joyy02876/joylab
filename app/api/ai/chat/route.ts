import { getBoardBundle, getProjectBundle, listAiMessages } from "@/lib/data";
import { AiNotConfiguredError, buildContext, getAiConfig, runAiChat } from "@/lib/ai";
import { ensureSchema, getDb, newId, nowIso } from "@/db/client";
import { aiMessages } from "@/db/schema";
import { badRequest, notFound, ok, parseJson } from "@/lib/http";
import { aiChatSchema } from "@/lib/schemas";
import { NextResponse } from "next/server";

export const maxDuration = 60;

export async function POST(request: Request) {
  const parsed = await parseJson(request, aiChatSchema);
  if (!parsed.success) return parsed.response;
  const input = parsed.data;

  const config = await getAiConfig();
  if (!config.configured) {
    return NextResponse.json(
      {
        error:
          "No AI model is connected yet. Add a free Gemini key in Settings → AI model, or set GEMINI_API_KEY in .env.local.",
        code: "not_configured",
      },
      { status: 503 },
    );
  }

  if (input.boardId && !(await getBoardBundle(input.boardId))) return notFound("Board not found");
  if (input.projectId && !(await getProjectBundle(input.projectId))) return notFound("Project not found");
  if (input.mode === "organizer" && !input.boardId) {
    return badRequest("The Board Organizer needs a board attached for context");
  }

  await ensureSchema();
  const db = getDb();
  const history = (await listAiMessages(input.projectId, input.boardId))
    .filter((m) => m.role === "user" || m.role === "assistant")
    .slice(-8)
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

  const userMessage = {
    id: newId(),
    projectId: input.projectId ?? null,
    boardId: input.boardId ?? null,
    mode: input.mode,
    role: "user",
    content: input.message,
    createdAt: nowIso(),
  };
  await db.insert(aiMessages).values(userMessage).run();

  try {
    const context = await buildContext({ projectId: input.projectId, boardId: input.boardId });
    const reply = await runAiChat({
      mode: input.mode,
      messages: [...history, { role: "user", content: input.message }],
      context,
    });
    const assistantMessage = {
      id: newId(),
      projectId: input.projectId ?? null,
      boardId: input.boardId ?? null,
      mode: input.mode,
      role: "assistant",
      content: reply,
      createdAt: nowIso(),
    };
    await db.insert(aiMessages).values(assistantMessage).run();
    return ok({ userMessage, assistantMessage });
  } catch (error) {
    if (error instanceof AiNotConfiguredError) {
      return NextResponse.json({ error: error.message, code: "not_configured" }, { status: 503 });
    }
    const message = error instanceof Error ? error.message : "The model request failed";
    const friendly = /returned 401|returned 403/.test(message)
      ? "The connected key was rejected by the provider. Reconnect it under Settings → AI model."
      : message;
    return NextResponse.json({ error: friendly, userMessage }, { status: 502 });
  }
}
