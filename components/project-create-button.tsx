"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { Modal } from "@/components/modal";
import { PROJECT_STATUSES, PROJECT_TYPES } from "@/lib/constants";

export function ProjectCreateButton({
  clients,
  label = "New project",
  variant = "primary",
}: {
  clients: { id: string; name: string; company: string }[];
  label?: string;
  variant?: "primary" | "default";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "photography",
    status: "idea",
    clientId: "",
    dueDate: "",
  });

  function update(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function openModal() {
    setForm({ title: "", description: "", type: "photography", status: "idea", clientId: "", dueDate: "" });
    setError("");
    setOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.title.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          type: form.type,
          status: form.status,
          clientId: form.clientId || null,
          dueDate: form.dueDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not create the project");
      setOpen(false);
      setForm({ title: "", description: "", type: "photography", status: "idea", clientId: "", dueDate: "" });
      router.push(`/projects/${data.project.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the project");
      setSaving(false);
    }
  }

  return (
    <>
      <button className={variant === "primary" ? "btn btn-primary" : "btn"} onClick={openModal}>
        <Plus size={14} /> {label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="New project">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div>
            <label className="field-label" htmlFor="project-title">
              Working title
            </label>
            <input
              id="project-title"
              className="input"
              autoFocus
              placeholder="e.g. Tidal Sessions"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              maxLength={200}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="project-description">
              One-line intent <span style={{ color: "var(--faint)" }}>optional</span>
            </label>
            <input
              id="project-description"
              className="input"
              placeholder="What is this, in one sentence?"
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="project-type">
                Discipline
              </label>
              <select id="project-type" className="select" value={form.type} onChange={(e) => update("type", e.target.value)}>
                {PROJECT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="project-status">
                Status
              </label>
              <select id="project-status" className="select" value={form.status} onChange={(e) => update("status", e.target.value)}>
                {PROJECT_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="project-client">
                Client <span style={{ color: "var(--faint)" }}>optional</span>
              </label>
              <select id="project-client" className="select" value={form.clientId} onChange={(e) => update("clientId", e.target.value)}>
                <option value="">No client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="project-due">
                Due <span style={{ color: "var(--faint)" }}>optional</span>
              </label>
              <input
                id="project-due"
                type="date"
                className="input"
                value={form.dueDate}
                onChange={(e) => update("dueDate", e.target.value)}
              />
            </div>
          </div>
          {error && (
            <p className="text-[12.5px]" style={{ color: "var(--danger)" }}>
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 mt-1">
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!form.title.trim() || saving}>
              {saving && <Loader2 size={14} className="animate-spin" />}
              Create project
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
