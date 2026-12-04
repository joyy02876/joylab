"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/modal";

interface ClientRecord {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  notes: string;
}

export function ClientFormButton({
  client,
  label,
  variant = "primary",
  small = false,
}: {
  client?: ClientRecord;
  label?: string;
  variant?: "primary" | "default";
  small?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: client?.name ?? "",
    company: client?.company ?? "",
    email: client?.email ?? "",
    phone: client?.phone ?? "",
    notes: client?.notes ?? "",
  });

  function update(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function openModal() {
    setForm({
      name: client?.name ?? "",
      company: client?.company ?? "",
      email: client?.email ?? "",
      phone: client?.phone ?? "",
      notes: client?.notes ?? "",
    });
    setError("");
    setOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.name.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(client ? `/api/clients/${client.id}` : "/api/clients", {
        method: client ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save the client");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the client");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!client) return;
    if (!window.confirm(`Delete ${client.name}? Projects will be kept and unlinked.`)) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/clients/${client.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setOpen(false);
      router.refresh();
    } catch {
      setError("Could not delete the client");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        className={variant === "primary" ? `btn ${small ? "btn-sm" : "btn-primary"}` : `btn ${small ? "btn-sm" : ""}`}
        onClick={openModal}
      >
        {client ? <Pencil size={12} /> : <Plus size={13} />}
        {label ?? (client ? "Edit" : "New client")}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={client ? "Edit client" : "New client"} width={480}>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div>
            <label className="field-label" htmlFor="client-name">
              Name
            </label>
            <input
              id="client-name"
              className="input"
              autoFocus
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              maxLength={200}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="client-company">
              Company
            </label>
            <input
              id="client-company"
              className="input"
              value={form.company}
              onChange={(e) => update("company", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="client-email">
                Email
              </label>
              <input
                id="client-email"
                className="input"
                type="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="client-phone">
                Phone
              </label>
              <input
                id="client-phone"
                className="input"
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="field-label" htmlFor="client-notes">
              Notes
            </label>
            <textarea
              id="client-notes"
              className="textarea"
              style={{ minHeight: 80 }}
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
            />
          </div>
          {error && (
            <p className="text-[12.5px]" style={{ color: "var(--danger)" }}>
              {error}
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            {client ? (
              <button type="button" className="btn btn-sm btn-danger" onClick={remove} disabled={saving}>
                <Trash2 size={12} /> Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={!form.name.trim() || saving}>
                {saving && <Loader2 size={14} className="animate-spin" />}
                {client ? "Save" : "Create client"}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}
