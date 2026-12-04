import { getBoardBundle, getProjectBundle, elementPlainText } from "@/lib/data";
import type { AiConfigStatus, ElementContent } from "@/lib/types";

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

export function getAiConfig(): AiConfigStatus {
  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "";
  const baseUrl = (process.env.AI_BASE_URL || process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  return { configured: key.trim().length > 0, baseUrl, model, source: key ? "env" : "none" };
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

export function buildContext(input: { projectId?: string | null; boardId?: string | null }): string {
  const parts: string[] = [];
  const projectId = input.projectId ?? null;
  const boardId = input.boardId ?? null;

  if (boardId) {
    const bundle = getBoardBundle(boardId);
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
    const bundle = getProjectBundle(projectId);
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
  const config = getAiConfig();
  if (!config.configured) {
    throw new AiNotConfiguredError();
  }
  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "";
  const system = [
    MODE_SYSTEM[input.mode] ?? MODE_SYSTEM.partner,
    "Respond in plain language with short paragraphs or tight lists. No markdown tables. Cite only what is in the context.",
  ].join(" ");
  const contextBlock = input.context
    ? `\n\nWORKSPACE CONTEXT (provided by the user for this conversation):\n${input.context}`
    : "\n\nNo workspace context was attached. Say so if the request depends on it.";

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);
  try {
    const res = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.8,
        max_tokens: 900,
        messages: [
          { role: "system", content: system + contextBlock },
          ...input.messages.slice(-12),
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Model provider returned ${res.status}. ${detail.slice(0, 240)}`);
    }
    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = json.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("The model returned an empty response.");
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

export class AiNotConfiguredError extends Error {
  constructor() {
    super("AI is not configured. Add AI_API_KEY to .env.local to enable model-powered help.");
    this.name = "AiNotConfiguredError";
  }
}

export interface BoardInsight {
  id: string;
  severity: "info" | "suggestion" | "warning";
  title: string;
  detail: string;
}

export function analyzeBoardLocally(boardId: string): { boardTitle: string; insights: BoardInsight[] } | null {
  const bundle = getBoardBundle(boardId);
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
