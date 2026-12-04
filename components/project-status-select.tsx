"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PROJECT_STATUSES } from "@/lib/constants";

export function ProjectStatusSelect({ projectId, status }: { projectId: string; status: string }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [saving, setSaving] = useState(false);

  async function change(next: string) {
    const previous = value;
    setValue(next);
    if (next === "completed" && !window.confirm("Mark this project complete? This is the point where a Project Autopsy would begin.")) {
      setValue(previous);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      setValue(previous);
    } finally {
      setSaving(false);
    }
  }

  return (
    <label className="inline-flex items-center gap-2">
      <span className={`status-dot status-${value}`} />
      <select
        className="select"
        style={{ height: 30, width: "auto", fontSize: 12.5, paddingRight: 26, background: "transparent", borderColor: "var(--line-strong)" }}
        value={value}
        disabled={saving}
        onChange={(e) => change(e.target.value)}
        aria-label="Project status"
      >
        {PROJECT_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}
