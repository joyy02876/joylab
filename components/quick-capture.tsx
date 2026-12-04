"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";

export function QuickCapture() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed, status: "idea" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not create the project");
      setTitle("");
      router.push(`/projects/${data.project.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the project");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="flex gap-2">
        <input
          className="input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Capture something you want to make…"
          maxLength={200}
          aria-label="New project title"
        />
        <button className="btn btn-primary" type="submit" disabled={!title.trim() || saving}>
          {saving ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
          Start
        </button>
      </div>
      {error && (
        <p className="mt-2 text-[12px]" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      )}
    </form>
  );
}
