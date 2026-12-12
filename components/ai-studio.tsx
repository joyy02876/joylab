"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowUp, Loader2, ScanSearch, Sparkles, Wand2 } from "lucide-react";
import type { AiConfigStatus } from "@/lib/types";

interface Mode {
  id: string;
  label: string;
  blurb: string;
}

interface ChatMessage {
  id: string;
  role: string;
  content: string;
  mode: string;
  createdAt: string;
}

interface Insight {
  id: string;
  severity: "info" | "suggestion" | "warning";
  title: string;
  detail: string;
}

const PROMPTS: Record<string, string> = {
  partner: "Find three creative directions in this material that I haven't named yet.",
  organizer: "Group this board into clear sections and propose a name for each.",
  story: "Where does this story lose tension, and what scene would fix it?",
  production: "Turn this into a practical shot list ordered by lighting setup.",
  analyst: "Separate what is objectively strong from what is missing. No flattery.",
};

export function AiStudio({
  config,
  modes,
  projects,
  boards,
  initialProjectId,
  initialBoardId,
}: {
  config: AiConfigStatus;
  modes: Mode[];
  projects: { id: string; title: string }[];
  boards: { id: string; title: string; projectId: string | null }[];
  initialProjectId: string | null;
  initialBoardId: string | null;
}) {
  const [mode, setMode] = useState("partner");
  const [projectId, setProjectId] = useState(initialProjectId ?? "");
  const [boardId, setBoardId] = useState(initialBoardId ?? "");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [insightBoardId, setInsightBoardId] = useState(initialBoardId ?? "");
  const [insights, setInsights] = useState<Insight[] | null>(null);
  const [insightTitle, setInsightTitle] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [insightError, setInsightError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const scopedBoards = useMemo(
    () => (projectId ? boards.filter((b) => b.projectId === projectId) : boards),
    [projectId, boards],
  );

  const loadMessages = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const params = new URLSearchParams();
      if (projectId) params.set("projectId", projectId);
      if (boardId) params.set("boardId", boardId);
      const res = await fetch(`/api/ai/messages?${params.toString()}`);
      const data = await res.json();
      setMessages(data.messages ?? []);
    } catch {
      setMessages([]);
    } finally {
      setLoadingHistory(false);
    }
  }, [projectId, boardId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending]);

  useEffect(() => {
    if (boardId && !scopedBoards.some((b) => b.id === boardId)) setBoardId("");
    if (insightBoardId && !scopedBoards.some((b) => b.id === insightBoardId)) setInsightBoardId("");
  }, [projectId, boardId, insightBoardId, scopedBoards]);

  async function send() {
    const message = input.trim();
    if (!message || sending) return;
    if (!config.configured) {
      setError("No AI model is connected yet. Connect a free Gemini key in Settings → AI model. Local board analysis below works without it.");
      return;
    }
    setSending(true);
    setError("");
    setInput("");
    const tempId = `temp-${Date.now()}`;
    setMessages((list) => [
      ...list,
      { id: tempId, role: "user", content: message, mode, createdAt: new Date().toISOString() },
    ]);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          message,
          projectId: projectId || null,
          boardId: boardId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "The model request failed");
      setMessages((list) => [
        ...list.filter((m) => m.id !== tempId),
        data.userMessage,
        data.assistantMessage,
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The model request failed");
    } finally {
      setSending(false);
    }
  }

  async function analyze() {
    if (!insightBoardId) return;
    setAnalyzing(true);
    setInsightError("");
    setInsights(null);
    try {
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId: insightBoardId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Analysis failed");
      setInsights(data.insights ?? []);
      setInsightTitle(data.boardTitle ?? "");
    } catch (err) {
      setInsightError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      {!config.configured && (
        <div
          className="card p-5 rise"
          style={{ borderColor: "color-mix(in srgb, var(--accent) 30%, var(--line))" }}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Sparkles size={16} style={{ color: "var(--accent)", marginTop: 2, flex: "none" }} />
              <div>
                <div className="text-[13.5px] mb-1" style={{ color: "var(--text)" }}>
                  Connect a model to chat with the studio.
                </div>
                <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--muted)", maxWidth: 520 }}>
                  Google Gemini has a free tier and connects in about a minute with a key from Google AI Studio. Local
                  board analysis below works with or without it, and nothing is sent until you press send.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link href="/settings#ai" className="btn btn-sm btn-primary">
                Connect Gemini (free)
              </Link>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="btn btn-sm"
              >
                Get a key
              </a>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[240px_1fr] items-start">
        <div className="flex flex-col gap-4">
          <div className="card p-2">
            <div className="kicker px-2.5 pt-2 pb-1.5">Mode</div>
            {modes.map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className="w-full text-left rounded-lg px-2.5 py-2.5 transition-colors"
                style={{
                  background: mode === m.id ? "var(--bg-elev-2)" : "transparent",
                  border: "1px solid",
                  borderColor: mode === m.id ? "var(--line-strong)" : "transparent",
                }}
              >
                <div className="text-[12.5px]" style={{ color: mode === m.id ? "var(--text)" : "var(--text-soft)" }}>
                  {m.label}
                </div>
                <div className="text-[10.5px] leading-snug mt-0.5" style={{ color: "var(--faint)" }}>
                  {m.blurb}
                </div>
              </button>
            ))}
          </div>

          <div className="card p-4 flex flex-col gap-3">
            <div className="kicker">Context</div>
            <div>
              <label className="field-label" htmlFor="ai-project">
                Project
              </label>
              <select
                id="ai-project"
                className="select"
                style={{ height: 32, fontSize: 12.5 }}
                value={projectId}
                onChange={(event) => setProjectId(event.target.value)}
              >
                <option value="">Whole workspace</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="ai-board">
                Board <span style={{ color: "var(--faint)" }}>optional</span>
              </label>
              <select
                id="ai-board"
                className="select"
                style={{ height: 32, fontSize: 12.5 }}
                value={boardId}
                onChange={(event) => setBoardId(event.target.value)}
              >
                <option value="">No specific board</option>
                {scopedBoards.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-[10.5px] leading-relaxed" style={{ color: "var(--faint)" }}>
              Context is assembled on the server from your saved brief, boards and tasks. Nothing is sent until you press
              send.
            </p>
            {boardId && (
              <Link href={`/boards/${boardId}`} className="text-[11px] link-underline" style={{ color: "var(--accent)" }}>
                Open this board
              </Link>
            )}
          </div>

          <div className="card p-4">
            <div className="kicker mb-2">Model</div>
            <p className="text-[11.5px] leading-relaxed" style={{ color: "var(--muted)" }}>
              {config.configured ? (
                <>
                  Connected to{" "}
                  <span style={{ color: "var(--text-soft)" }}>
                    {config.provider === "gemini" ? "Google Gemini" : config.provider === "openai" ? "OpenAI" : "Custom"} ·{" "}
                    {config.model}
                  </span>
                  <br />
                  <span style={{ color: "var(--faint)" }}>{config.baseUrl}</span>
                </>
              ) : (
                <>
                  Not connected.{" "}
                  <Link href="/settings#ai" className="link-underline" style={{ color: "var(--accent)" }}>
                    Connect Gemini
                  </Link>{" "}
                  or use local analysis.
                </>
              )}
            </p>
          </div>
        </div>

        <div className="card flex flex-col min-h-[520px]" style={{ overflow: "hidden" }}>
          <div className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom: "1px solid var(--line)" }}>
            <div className="flex items-center gap-2">
              <Sparkles size={14} style={{ color: "var(--accent)" }} />
              <span className="text-[12.5px]" style={{ color: "var(--text-soft)" }}>
                {modes.find((m) => m.id === mode)?.label}
              </span>
            </div>
            <span className="text-[10.5px]" style={{ color: "var(--faint)" }}>
              {messages.length} saved message{messages.length === 1 ? "" : "s"}
            </span>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 flex flex-col gap-4" style={{ maxHeight: 520 }}>
            {loadingHistory ? (
              <div className="text-[12px] text-center py-8" style={{ color: "var(--faint)" }}>
                Loading context…
              </div>
            ) : messages.length === 0 ? (
              <div className="py-10 text-center">
                <div className="serif text-[20px] mb-2">Bring the real work</div>
                <p className="text-[12.5px] mb-5" style={{ color: "var(--muted)", maxWidth: 420, margin: "0 auto 20px" }}>
                  Attach a project or board on the left. The assistant responds to your actual material — not a generic
                  creative pep talk.
                </p>
                <button
                  className="btn btn-sm"
                  onClick={() => setInput(PROMPTS[mode] ?? PROMPTS.partner)}
                >
                  <Wand2 size={12} /> Use a starter prompt
                </button>
              </div>
            ) : (
              messages.map((message) => (
                <div key={message.id} className="ai-bubble" data-role={message.role}>
                  <div className="text-[9.5px] uppercase tracking-[0.14em] mb-1.5" style={{ color: "var(--faint)" }}>
                    {message.role === "user" ? "You" : "Studio"}
                  </div>
                  <div className="prose-joy" style={{ color: message.role === "user" ? "var(--text)" : "var(--text-soft)" }}>
                    {message.content}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="ai-bubble" data-role="assistant">
                <div className="inline-flex items-center gap-2 text-[12px]" style={{ color: "var(--muted)" }}>
                  <Loader2 size={12} className="animate-spin" /> Reading your context…
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="px-5 py-2.5 text-[11.5px]" style={{ color: "var(--danger)", borderTop: "1px solid var(--line)" }}>
              {error}
            </div>
          )}

          <div className="p-3.5" style={{ borderTop: "1px solid var(--line)", background: "var(--bg-soft)" }}>
            <div className="flex items-end gap-2">
              <textarea
                className="textarea"
                style={{ minHeight: 42, height: 42, fontSize: 13.5, background: "var(--bg-elev)" }}
                placeholder={
                  config.configured
                    ? `Ask the ${modes.find((m) => m.id === mode)?.label.toLowerCase()}… (Enter to send)`
                    : "Connect a model to chat, or use local analysis below"
                }
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    send();
                  }
                }}
                rows={1}
              />
              <button
                className="btn btn-primary"
                style={{ height: 42, width: 42, padding: 0, flex: "none" }}
                onClick={send}
                disabled={!input.trim() || sending}
                aria-label="Send message"
              >
                {sending ? <Loader2 size={15} className="animate-spin" /> : <ArrowUp size={16} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card card-pad">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <div className="kicker mb-1.5">Works without a model</div>
            <h2 className="section-title">Local board analysis</h2>
            <p className="text-[12.5px] mt-1" style={{ color: "var(--muted)" }}>
              Deterministic checks on a saved board: missing captions, duplicate references, structural gaps.
            </p>
          </div>
          <div className="flex items-end gap-2">
            <div>
              <label className="field-label" htmlFor="insight-board">
                Board
              </label>
              <select
                id="insight-board"
                className="select"
                style={{ height: 33, minWidth: 200, fontSize: 12.5 }}
                value={insightBoardId}
                onChange={(event) => setInsightBoardId(event.target.value)}
              >
                <option value="">Choose a board…</option>
                {scopedBoards.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            </div>
            <button className="btn" onClick={analyze} disabled={!insightBoardId || analyzing}>
              {analyzing ? <Loader2 size={13} className="animate-spin" /> : <ScanSearch size={13} />}
              Analyse
            </button>
          </div>
        </div>

        {insightError && (
          <p className="text-[12px]" style={{ color: "var(--danger)" }}>
            {insightError}
          </p>
        )}

        {insights && (
          <div>
            {insightTitle && (
              <div className="text-[11.5px] mb-3" style={{ color: "var(--faint)" }}>
                {insightTitle} · computed locally, no model involved
              </div>
            )}
            <div className="grid gap-2 md:grid-cols-2">
              {insights.map((insight) => (
                <div key={insight.id} className="insight" data-severity={insight.severity}>
                  <div className="text-[12.5px] mb-1" style={{ color: "var(--text)" }}>
                    {insight.title}
                  </div>
                  <p className="text-[11.5px] leading-relaxed" style={{ color: "var(--muted)" }}>
                    {insight.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {!insights && !insightError && (
          <p className="text-[12px] py-3" style={{ color: "var(--faint)" }}>
            Pick a board and run the analysis. Results are derived only from elements stored in that board.
          </p>
        )}
      </div>
    </div>
  );
}
