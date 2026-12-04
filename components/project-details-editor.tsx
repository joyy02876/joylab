"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil } from "lucide-react";
import { Modal } from "@/components/modal";
import { PROJECT_TYPES } from "@/lib/constants";

export function ProjectDetailsEditor({
  project,
  clients,
}: {
  project: {
    id: string;
    title: string;
    description: string;
    objective: string;
    brief: string;
    type: string;
    clientId: string | null;
    dueDate: string | null;
  };
  clients: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: project.title,
    description: project.description,
    objective: project.objective,
    brief: project.brief,
    type: project.type,
    clientId: project.clientId ?? "",
    dueDate: project.dueDate ?? "",
  });

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.title.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          objective: form.objective,
          brief: form.brief,
          type: form.type,
          clientId: form.clientId || null,
          dueDate: form.dueDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save changes");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save changes");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button className="btn btn-sm" onClick={() => setOpen(true)}>
        <Pencil size={12} /> Edit details
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Project details" width={640}>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div>
            <label className="field-label" htmlFor="edit-title">
              Title
            </label>
            <input
              id="edit-title"
              className="input"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              maxLength={200}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="edit-description">
              One-line intent
            </label>
            <input
              id="edit-description"
              className="input"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="edit-objective">
              Objective
            </label>
            <textarea
              id="edit-objective"
              className="textarea"
              style={{ minHeight: 70 }}
              value={form.objective}
              onChange={(e) => setForm((f) => ({ ...f, objective: e.target.value }))}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="edit-brief">
              Brief
            </label>
            <textarea
              id="edit-brief"
              className="textarea"
              style={{ minHeight: 130 }}
              value={form.brief}
              onChange={(e) => setForm((f) => ({ ...f, brief: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="field-label" htmlFor="edit-type">
                Discipline
              </label>
              <select id="edit-type" className="select" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
                {PROJECT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="edit-client">
                Client
              </label>
              <select
                id="edit-client"
                className="select"
                value={form.clientId}
                onChange={(e) => setForm((f) => ({ ...f, clientId: e.target.value }))}
              >
                <option value="">No client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="edit-due">
                Due
              </label>
              <input
                id="edit-due"
                type="date"
                className="input"
                value={form.dueDate}
                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
              />
            </div>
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
              Save details
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
