"use client";

import { useEffect, useState } from "react";
import type { AiConfigStatus } from "@/lib/types";

export function AiStatusBadge() {
  const [config, setConfig] = useState<AiConfigStatus | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/ai/status")
      .then((r) => r.json())
      .then((data) => {
        if (alive) setConfig(data.config ?? null);
      })
      .catch(() => {
        if (alive) setConfig(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  const ready = config?.configured === true;
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.12em] uppercase"
      style={{ color: "var(--faint)" }}
      title={ready ? `Model ready: ${config?.model}` : "No model configured. Local analysis still works."}
    >
      <span
        className="status-dot"
        style={{ background: ready ? "var(--success)" : "var(--faint)", width: 5, height: 5 }}
      />
      {ready ? "AI ready" : "AI off"}
    </span>
  );
}
