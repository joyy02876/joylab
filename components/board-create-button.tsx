"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { Modal } from "@/components/modal";
import { BOARD_KINDS } from "@/lib/constants";

export function BoardCreateButton({
  projects,
  projectId = null,
  label = "New board",
  small = false,
}: {
  projects: { id: string; title: string }[];
  projectId?: string | null;
  label?: string;
  small?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    kind: "freeform",
    projectId: projectId ?? "",
  });

  function openModal() {
    setForm({ title: "", kind: "freeform", projectId: projectId ?? "" });
    setError("");
    setOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.title.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/boards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          kind: form.kind,
          projectId: form.projectId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not create the board");
      setOpen(false);
      router.push(`/boards/${data.board.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the board");
      setSaving(false);
    }
  }

  return (
    <>
      <button className={small ? "btn btn-sm" : "btn"} onClick={openModal}>
        <Plus size={13} /> {label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="New board" width={460}>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div>
            <label className="field-label" htmlFor="board-title">
              Board title
            </label>
            <input
              id="board-title"
              className="input"
              autoFocus
              placeholder="e.g. Visual direction"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              maxLength={200}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="board-kind">
              Kind
            </label>
            <select
              id="board-kind"
              className="select"
              value={form.kind}
              onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value }))}
            >
              {BOARD_KINDS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="board-project">
              Project <span style={{ color: "var(--faint)" }}>optional</span>
            </label>
            <select
              id="board-project"
              className="select"
              value={form.projectId}
              onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value }))}
            >
              <option value="">Standalone board</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
          {error && (
            <p className="text-[12.5px]" style={{ color: "var(--danger)" }}>
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!form.title.trim() || saving}>
              {saving && <Loader2 size={14} className="animate-spin" />}
              Create board
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
