import { getBoardBundle, getProjectBundle, elementPlainText, getSetting } from "@/lib/data";
import type { AiConfigStatus, AiProvider, ElementContent } from "@/lib/types";

export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";
// 2.0 Flash was shut down in June 2026 and 2.5 Flash reroutes to 3.5 Flash-Lite, so
// name current models explicitly instead of relying on retired aliases.
export const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-3.8-flash"];

/** Gemini 3/4 models cannot turn thinking off; 2.5 models can. */
function geminiReasoning(model: string): "none" | "minimal" | undefined {
  if (/^gemini-2\.5/.test(model)) return "none";
  if (/^gemini-[34][.-]/.test(model)) return "minimal";
  return undefined;
}

export const AI_MODES = [
  {
    id: "partner",
    label: "Creative Partner",
    blurb: "Develop ideas, challenge assumptions, explore directions.",
  },
  {
    id: "organizer",
    label: "Board Organizer",
    blurb: "Find structure, groups and gaps in a board.",
  },
  {
    id: "story",
    label: "Story Consultant",
    blurb: "Narratives, pacing, scenes and storyboards.",
  },
  {
    id: "production",
    label: "Production Assistant",
    blurb: "Shot lists, schedules and equipment thinking.",
  },
  {
    id: "analyst",
    label: "Creative Analyst",
    blurb: "Review work honestly and turn it into next steps.",
  },
] as const;

export type AiMode = (typeof AI_MODES)[number]["id"];

function keyHintFor(key: string): string {
  return key ? `••••${key.slice(-4)}` : "";
}

async function resolveAiConfig(): Promise<AiConfigStatus & { apiKey: string }> {
  const geminiEnv = (process.env.GEMINI_API_KEY ?? "").trim();
  const genericEnv = (process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "").trim();
  const dbKey = (await getSetting("aiApiKey", "")).trim();
  const envKey = geminiEnv || genericEnv;
  const apiKey = envKey || dbKey;
  const source: AiConfigStatus["source"] = envKey ? "env" : dbKey ? "database" : "none";
  const savedProvider: AiProvider = (await getSetting("aiProvider", "gemini")) === "openai" ? "openai" : "gemini";
  const savedModel = (await getSetting("aiModel", "")).trim();

  if (!apiKey) {
    const provider = savedProvider;
    return {
      configured: false,
      provider,
      baseUrl: provider === "gemini" ? GEMINI_BASE_URL : "https://api.openai.com/v1",
      model: savedModel || (provider === "gemini" ? GEMINI_MODELS[0] : "gpt-4o-mini"),
      source: "none",
      keyHint: "",
      apiKey: "",
    };
  }

  const overrideBase = (process.env.AI_BASE_URL || process.env.OPENAI_BASE_URL || "").replace(/\/$/, "");
  if (overrideBase) {
    return {
      configured: true,
      provider: "custom",
      baseUrl: overrideBase,
      model: process.env.AI_MODEL || savedModel || "gpt-4o-mini",
      source,
      keyHint: keyHintFor(apiKey),
      apiKey,
    };
  }

  const provider: AiProvider = geminiEnv ? "gemini" : genericEnv ? "openai" : savedProvider;
  return {
    configured: true,
    provider,
    baseUrl: provider === "gemini" ? GEMINI_BASE_URL : "https://api.openai.com/v1",
    model: process.env.AI_MODEL || savedModel || (provider === "gemini" ? GEMINI_MODELS[0] : "gpt-4o-mini"),
    source,
    keyHint: keyHintFor(apiKey),
    apiKey,
  };
}

export async function getAiConfig(): Promise<AiConfigStatus> {
  const { apiKey: _apiKey, ...config } = await resolveAiConfig();
  return config;
}

export class AiConnectError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiConnectError";
  }
}

async function postChat(options: {
  baseUrl: string;
  apiKey: string;
  model: string;
  messages: { role: string; content: string }[];
  maxTokens: number;
  temperature?: number;
  timeoutMs?: number;
}): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 60_000);
  const body: Record<string, unknown> = {
    model: options.model,
    temperature: options.temperature ?? 0.8,
    max_tokens: options.maxTokens,
    messages: options.messages,
  };
  const reasoning = geminiReasoning(options.model);
  if (reasoning) body.reasoning_effort = reasoning;
  try {
    const res = await fetch(`${options.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${options.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      const error = new Error(`Model provider returned ${res.status}. ${detail.slice(0, 240)}`) as Error & {
        status?: number;
      };
      error.status = res.status;
      throw error;
    }
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = json.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("The model returned an empty response.");
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

/** Sends one tiny completion to prove the key and model work before we save them. */
export async function testAiConnection(apiKey: string, preferredModel?: string): Promise<{ model: string }> {
  const baseUrl = (
    process.env.AI_BASE_URL ||
    process.env.OPENAI_BASE_URL ||
    GEMINI_BASE_URL
  ).replace(/\/$/, "");
  // Fast Flash-Lite first: cheapest free-tier path, and clearly current.
  const candidates = [preferredModel, process.env.AI_MODEL, ...GEMINI_MODELS, "gemini-2.5-flash", "gpt-4o-mini"].filter(
    (model): model is string => Boolean(model && model.trim()),
  );
  const tried = new Set<string>();
  let lastDetail = "";
  let timeouts = 0;
  let rateLimited = false;

  for (const model of candidates) {
    if (tried.has(model)) continue;
    tried.add(model);
    const attempts = tried.size === 1 ? 2 : 1;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      try {
        await postChat({
          baseUrl,
          apiKey,
          model,
          maxTokens: 256,
          temperature: 0,
          timeoutMs: 12_000,
          messages: [{ role: "user", content: "Reply with the single word: ready" }],
        });
        return { model };
      } catch (err) {
        const error = err as Error & { status?: number };
        lastDetail = error.message;
        if (error.status === 401 || error.status === 403 || (error.status === 400 && /api key/i.test(error.message))) {
          throw new AiConnectError("That key was rejected by the provider. Check it was copied completely and is enabled.");
        }
        if (error.status === 429) {
          rateLimited = true;
          break;
        }
        if (error.name === "AbortError") {
          timeouts += 1;
          continue;
        }
        if (error.name === "TypeError") {
          throw new AiConnectError("Could not reach the provider from the server. Try again in a moment.");
        }
        // 404 / 400 usually means this model is not available to the key — try the next one.
        if (error.status === 404 || error.status === 400) break;
        throw new AiConnectError(lastDetail || "Could not reach the provider.");
      }
    }
    if (timeouts >= 2) break;
  }

  if (timeouts > 0) {
    throw new AiConnectError(
      "Gemini didn't answer within 12 seconds. Free-tier models sometimes queue — press Connect & test once more. If it keeps failing, create a fresh key in Google AI Studio and try that.",
    );
  }
  if (rateLimited) {
    throw new AiConnectError("The provider says this key is rate-limited right now. Try again in a minute.");
  }
  throw new AiConnectError(
    lastDetail
      ? `The key was accepted but no supported model answered. Last error: ${lastDetail}`
      : "No supported model answered with this key.",
  );
}

const MODE_SYSTEM: Record<AiMode, string> = {
  partner:
    "You are the Creative Partner inside JOY LAB, a private creative operating system. Help the user develop ideas, find directions and challenge assumptions. Be specific to the material you are given. Offer 2-3 concrete alternatives rather than generic advice. Never invent facts about the workspace.",
  organizer:
    "You are the Board Organizer inside JOY LAB. You receive a summary of a visual board's elements. Suggest concrete groupings, section titles and gaps. Propose exact changes the user can make manually. Never claim you changed the board yourself.",
  story:
    "You are a Story Consultant inside JOY LAB. Help with narrative structure, pacing, scenes and storyboards. Reference the actual project material you receive. Point out gaps and suggest specific scenes or beats.",
  production:
    "You are a Production Assistant inside JOY LAB. Help with shot lists, schedules and equipment organization. Be practical and specific. Do not invent equipment or dates that are not in the provided context.",
  analyst:
    "You are a Creative Analyst inside JOY LAB. Evaluate what is actually present in the provided context. Separate objective observations, subjective judgment and missing information. Never fabricate evidence, numbers or media you cannot see. End with 2-3 actionable improvements.",
};

export async function buildContext(input: { projectId?: string | null; boardId?: string | null }): Promise<string> {
  const parts: string[] = [];
  const projectId = input.projectId ?? null;
  const boardId = input.boardId ?? null;

  if (boardId) {
    const bundle = await getBoardBundle(boardId);
    if (bundle) {
      parts.push(`BOARD: ${bundle.board.title} (${bundle.board.kind})`);
      if (bundle.board.description) parts.push(`Board description: ${bundle.board.description}`);
      if (bundle.project) parts.push(`Parent project: ${bundle.project.title} [${bundle.project.status}]`);
      parts.push(`Board contains ${bundle.elements.length} elements:`);
      for (const el of bundle.elements.slice(0, 60)) {
        const text = elementPlainText(el.type, el.content).trim();
        parts.push(`- [${el.type}] ${text || "(empty)"}${el.content.url ? ` <${el.content.url}>` : ""}`);
      }
    }
  }

  if (projectId) {
    const bundle = await getProjectBundle(projectId);
    if (bundle) {
      const p = bundle.project;
      parts.push(
        [
          `PROJECT: ${p.title}`,
          `Status: ${p.status} | Type: ${p.type}`,
          p.description ? `Description: ${p.description}` : "",
          p.objective ? `Objective: ${p.objective}` : "",
          p.brief ? `Brief: ${p.brief}` : "",
          p.dueDate ? `Due: ${p.dueDate}` : "",
          bundle.client ? `Client: ${bundle.client.name}${bundle.client.company ? ` (${bundle.client.company})` : ""}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      );
      if (bundle.boards.length > 0) {
        parts.push(`Boards: ${bundle.boards.map((b) => `${b.title} [${b.kind}, ${b.elementCount} elements]`).join("; ")}`);
      }
      if (bundle.tasks.length > 0) {
        parts.push(
          `Tasks: ${bundle.tasks
            .slice(0, 15)
            .map((t) => `${t.title} (${t.status}${t.dueDate ? `, due ${t.dueDate}` : ""})`)
            .join("; ")}`,
        );
      }
      const recent = bundle.activities.slice(0, 6);
      if (recent.length > 0) {
        parts.push(`Recent activity: ${recent.map((a) => a.summary).join("; ")}`);
      }
    }
  }

  const text = parts.join("\n");
  return text.length > 8000 ? `${text.slice(0, 8000)}\n[context truncated]` : text;
}

export async function runAiChat(input: {
  mode: AiMode;
  messages: { role: "user" | "assistant"; content: string }[];
  context?: string;
}): Promise<string> {
  const config = await resolveAiConfig();
  if (!config.configured) {
    throw new AiNotConfiguredError();
  }
  const system = [
    MODE_SYSTEM[input.mode] ?? MODE_SYSTEM.partner,
    "Respond in plain language with short paragraphs or tight lists. No markdown tables. Cite only what is in the context.",
  ].join(" ");
  const contextBlock = input.context
    ? `\n\nWORKSPACE CONTEXT (provided by the user for this conversation):\n${input.context}`
    : "\n\nNo workspace context was attached. Say so if the request depends on it.";

  return postChat({
    baseUrl: config.baseUrl,
    apiKey: config.apiKey,
    model: config.model,
    temperature: 0.8,
    maxTokens: 900,
    messages: [{ role: "system", content: system + contextBlock }, ...input.messages.slice(-12)],
  });
}

export class AiNotConfiguredError extends Error {
  constructor() {
    super("No AI model is connected. Add a free Gemini key in Settings, or set GEMINI_API_KEY in .env.local.");
    this.name = "AiNotConfiguredError";
  }
}

export interface BoardInsight {
  id: string;
  severity: "info" | "suggestion" | "warning";
  title: string;
  detail: string;
}

export async function analyzeBoardLocally(
  boardId: string,
): Promise<{ boardTitle: string; insights: BoardInsight[] } | null> {
  const bundle = await getBoardBundle(boardId);
  if (!bundle) return null;
  const els = bundle.elements;
  const insights: BoardInsight[] = [];

  if (els.length === 0) {
    return {
      boardTitle: bundle.board.title,
      insights: [
        {
          id: "empty",
          severity: "info",
          title: "The board is empty",
          detail: "Add a heading, a few references and a note to give this board direction. Structure can come later.",
        },
      ],
    };
  }

  const images = els.filter((e) => e.type === "image");
  const links = els.filter((e) => e.type === "link");
  const notes = els.filter((e) => e.type === "note");
  const headings = els.filter((e) => e.type === "heading");
  const checklists = els.filter((e) => e.type === "checklist");

  const uncaptioned = images.filter((e) => !(e.content.caption ?? "").trim());
  if (uncaptioned.length > 0) {
    insights.push({
      id: "uncaptioned-images",
      severity: "suggestion",
      title: `${uncaptioned.length} image${uncaptioned.length === 1 ? "" : "s"} without a caption`,
      detail:
        "A one-line caption turns a reference into a decision. Say what you want to borrow from each image (light, palette, framing).",
    });
  }

  const seen = new Map<string, number>();
  for (const el of els) {
    const src = el.content.src || el.content.url;
    if (src) seen.set(src, (seen.get(src) ?? 0) + 1);
  }
  const duplicates = [...seen.entries()].filter(([, count]) => count > 1);
  if (duplicates.length > 0) {
    insights.push({
      id: "duplicates",
      severity: "warning",
      title: `${duplicates.length} duplicate reference${duplicates.length === 1 ? "" : "s"}`,
      detail: "The same image or link appears more than once. Remove duplicates so the board reflects distinct references.",
    });
  }

  const emptyNotes = notes.filter((e) => !(e.content.text ?? "").trim());
  if (emptyNotes.length > 0) {
    insights.push({
      id: "empty-notes",
      severity: "info",
      title: `${emptyNotes.length} empty note${emptyNotes.length === 1 ? "" : "s"}`,
      detail: "Empty notes are placeholders. Fill them in or delete them to keep the board honest.",
    });
  }

  if (els.length >= 8 && headings.length === 0) {
    insights.push({
      id: "no-structure",
      severity: "suggestion",
      title: "No section headings yet",
      detail: `${els.length} elements are floating with no labels. Two or three headings (e.g. "References", "Direction", "Open questions") would make the board scannable.`,
    });
  }

  const untitledLinks = links.filter((e) => !(e.content.title ?? "").trim());
  if (untitledLinks.length > 0) {
    insights.push({
      id: "untitled-links",
      severity: "info",
      title: `${untitledLinks.length} link${untitledLinks.length === 1 ? "" : "s"} without a title`,
      detail: "Name each link after what it contributes, not where it comes from.",
    });
  }

  for (const checklist of checklists) {
    const items = checklist.content.items ?? [];
    const done = items.filter((i) => i.done).length;
    if (items.length === 0) {
      insights.push({
        id: `empty-checklist-${checklist.id}`,
        severity: "info",
        title: "An empty checklist",
        detail: "Add the next three concrete steps, or remove the checklist to reduce visual noise.",
      });
    } else if (done === items.length && items.length > 0) {
      insights.push({
        id: `done-checklist-${checklist.id}`,
        severity: "info",
        title: `Checklist complete: ${checklist.content.title || "Untitled"}`,
        detail: "Everything here is done. Consider moving finished work into the project record and clearing the board.",
      });
    }
  }

  if (images.length >= 3) {
    const sizes = new Set(images.map((i) => `${Math.round(i.width)}x${Math.round(i.height)}`));
    if (sizes.size === 1) {
      insights.push({
        id: "uniform-image-size",
        severity: "suggestion",
        title: "Every image is the same size",
        detail: "Varying scale creates hierarchy. Make the references that matter most larger than the supporting ones.",
      });
    }
  }

  const types = new Map<string, number>();
  for (const el of els) types.set(el.type, (types.get(el.type) ?? 0) + 1);
  const summary = [...types.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([type, count]) => `${count} ${type}${count === 1 ? "" : "s"}`)
    .join(", ");
  insights.push({
    id: "composition",
    severity: "info",
    title: "Board composition",
    detail: `${els.length} elements: ${summary}. ${
      images.length > 0 && notes.length === 0
        ? "There are references but no written intent yet. Add a note stating the direction."
        : "This is a local observation computed from your saved board, not model output."
    }`,
  });

  return { boardTitle: bundle.board.title, insights };
}
