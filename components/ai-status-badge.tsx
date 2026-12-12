"use client";

import type { AiConfigStatus } from "@/lib/types";

export function AiStatusBadge({ config }: { config: AiConfigStatus }) {
  const ready = config.configured;
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.12em] uppercase"
      style={{ color: "var(--faint)" }}
      title={ready ? `Model ready: ${config.model}` : "No model connected. Local analysis still works."}
    >
      <span
        className="status-dot"
        style={{ background: ready ? "var(--success)" : "var(--faint)", width: 5, height: 5 }}
      />
      {ready ? "AI ready" : "AI off"}
    </span>
  );
}
