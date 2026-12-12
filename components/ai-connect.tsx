"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, ExternalLink, Loader2, ShieldCheck, Sparkles, Unplug } from "lucide-react";
import type { AiConfigStatus } from "@/lib/types";

function providerLabel(config: AiConfigStatus): string {
  if (config.provider === "gemini") return "Google Gemini";
  if (config.provider === "openai") return "OpenAI";
  return "Custom endpoint";
}

export function AiConnect({ config }: { config: AiConfigStatus }) {
  const router = useRouter();
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState<"connect" | "test" | "disconnect" | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function connect(event: React.FormEvent) {
    event.preventDefault();
    if (!apiKey.trim() || busy) return;
    setBusy("connect");
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/ai/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: apiKey.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not connect the key");
      setApiKey("");
      setMessage(`Connected to ${providerLabel(data.config as AiConfigStatus)}. It answered a test message.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect the key");
    } finally {
      setBusy(null);
    }
  }

  async function test() {
    setBusy("test");
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/ai/config", { method: "PATCH" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "The test failed");
      setMessage(data.tested === false ? `Using the key from .env.local (${data.model}).` : `Model answered: ${data.model}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The test failed");
    } finally {
      setBusy(null);
    }
  }

  async function disconnect() {
    if (!window.confirm("Disconnect the AI model? The key is removed from this workspace; saved conversations stay.")) return;
    setBusy("disconnect");
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/ai/config", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not disconnect");
      setMessage("Model disconnected. Local board analysis still works.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not disconnect");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="card card-pad" id="ai">
      <div className="flex items-start justify-between gap-4 mb-1">
        <div>
          <h2 className="section-title mb-1">AI model</h2>
          <p className="text-[12.5px]" style={{ color: "var(--muted)" }}>
            Optional. The workspace is fully usable without one; local board analysis always works.
          </p>
        </div>
        <span
          className="chip shrink-0"
          style={
            config.configured
              ? { color: "var(--success)", borderColor: "color-mix(in srgb, var(--success) 35%, transparent)" }
              : undefined
          }
        >
          {config.configured ? "Connected" : "Not connected"}
        </span>
      </div>

      {config.configured ? (
        <>
          <div className="panel p-4 mt-4 text-[12.5px] flex flex-col gap-2">
            <div className="flex justify-between gap-4">
              <span style={{ color: "var(--faint)" }}>Provider</span>
              <span style={{ color: "var(--text-soft)" }}>{providerLabel(config)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span style={{ color: "var(--faint)" }}>Model</span>
              <span style={{ color: "var(--text-soft)" }}>{config.model}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span style={{ color: "var(--faint)" }}>Key</span>
              <span style={{ color: "var(--text-soft)" }}>
                {config.keyHint || "—"} · {config.source === "env" ? "from server environment" : "saved in this workspace"}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span style={{ color: "var(--faint)" }}>Endpoint</span>
              <span className="truncate" style={{ color: "var(--text-soft)", maxWidth: 380 }}>
                {config.baseUrl}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-4">
            <button className="btn btn-sm" onClick={test} disabled={busy !== null}>
              {busy === "test" ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
              {busy === "test" ? "Asking the model…" : "Send a test message"}
            </button>
            {config.source === "database" ? (
              <button className="btn btn-sm" onClick={disconnect} disabled={busy !== null}>
                {busy === "disconnect" ? <Loader2 size={12} className="animate-spin" /> : <Unplug size={12} />}
                Disconnect
              </button>
            ) : (
              <span className="text-[11.5px]" style={{ color: "var(--faint)" }}>
                Managed by <code>GEMINI_API_KEY</code> in <code>.env.local</code>.
              </span>
            )}
            <Link href="/ai" className="btn btn-sm btn-primary">
              Open AI Studio
            </Link>
          </div>
        </>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="text-[12.5px] leading-relaxed" style={{ color: "var(--muted)" }}>
            <p className="mb-3">
              <strong style={{ color: "var(--text)" }}>Recommended: Google Gemini.</strong> It has a genuinely free tier
              (no credit card) and speaks the same protocol this app already uses.
            </p>
            <ol className="flex flex-col gap-2.5" style={{ paddingLeft: 18, listStyle: "decimal" }}>
              <li>
                Open{" "}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="link-underline inline-flex items-center gap-1"
                  style={{ color: "var(--accent)" }}
                >
                  Google AI Studio <ExternalLink size={11} />
                </a>{" "}
                and sign in with a Google account.
              </li>
              <li>Create an API key and copy it (starts with <code>AIza…</code>).</li>
              <li>Paste it here. JOY LAB sends one tiny test message before saving anything.</li>
            </ol>
            <p className="mt-3 flex items-start gap-2" style={{ color: "var(--faint)" }}>
              <ShieldCheck size={13} style={{ color: "var(--success)", marginTop: 2, flex: "none" }} />
              The key is stored in this workspace&apos;s local database, never exposed to the browser, and only used on the
              server when you press send. Images are never uploaded; only captions and board text are shared.
            </p>
          </div>

          <form onSubmit={connect} className="panel p-4 flex flex-col gap-3">
            <div>
              <label className="field-label" htmlFor="ai-key">
                Gemini API key
              </label>
              <input
                id="ai-key"
                className="input"
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder="AIza…"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={apiKey.trim().length < 20 || busy !== null}>
              {busy === "connect" ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              {busy === "connect" ? "Testing the key…" : "Connect & test"}
            </button>
            <p className="text-[10.5px] leading-relaxed" style={{ color: "var(--faint)" }}>
              A key copied by mistake fails the test and is not saved.
            </p>
          </form>
        </div>
      )}

      {message && (
        <p className="mt-3 text-[12px] flex items-center gap-1.5" style={{ color: "var(--success)" }}>
          <Check size={13} /> {message}
        </p>
      )}
      {error && (
        <p className="mt-3 text-[12px] flex items-start gap-1.5" style={{ color: "var(--danger)" }}>
          <AlertCircle size={13} style={{ marginTop: 2, flex: "none" }} /> {error}
        </p>
      )}
    </section>
  );
}
