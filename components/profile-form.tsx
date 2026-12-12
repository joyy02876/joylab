"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { PROFILE_ROLES } from "@/lib/roles";

export function ProfileForm({ initialName, initialRole }: { initialName: string; initialRole: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [role, setRole] = useState(initialRole);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const dirty = name.trim() !== initialName || role.trim() !== initialRole;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), role: role.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save your profile");
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div>
        <label className="field-label" htmlFor="profile-name">
          Name
        </label>
        <input
          id="profile-name"
          className="input"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Your name"
          maxLength={120}
        />
        <p className="text-[11px] mt-1.5" style={{ color: "var(--faint)" }}>
          Shown in the greeting and as your initials in the sidebar.
        </p>
      </div>

      <div>
        <label className="field-label" htmlFor="profile-role">
          What you make
        </label>
        <input
          id="profile-role"
          className="input"
          value={role}
          onChange={(event) => setRole(event.target.value)}
          placeholder="e.g. Photographer, designer, producer"
          maxLength={80}
          list="profile-roles"
        />
        <datalist id="profile-roles">
          {PROFILE_ROLES.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      </div>

      <div className="flex items-center gap-3">
        <button className="btn btn-primary" type="submit" disabled={saving || !dirty}>
          {saving ? <Loader2 size={13} className="animate-spin" /> : saved ? <Check size={13} /> : null}
          {saved ? "Saved" : "Save profile"}
        </button>
        {error && (
          <span className="text-[12px]" style={{ color: "var(--danger)" }}>
            {error}
          </span>
        )}
      </div>
    </form>
  );
}
