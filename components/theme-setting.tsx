"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeSetting() {
  const [light, setLight] = useState(false);

  useEffect(() => {
    setLight(document.documentElement.classList.contains("light"));
  }, []);

  function apply(next: boolean) {
    setLight(next);
    document.documentElement.classList.toggle("light", next);
    try {
      localStorage.setItem("joylab-theme", next ? "light" : "dark");
    } catch {
      // storage can be unavailable
    }
  }

  return (
    <div className="flex gap-2">
      <button
        className="btn btn-sm"
        onClick={() => apply(false)}
        style={!light ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
      >
        <Moon size={12} /> Dark
      </button>
      <button
        className="btn btn-sm"
        onClick={() => apply(true)}
        style={light ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
      >
        <Sun size={12} /> Light
      </button>
    </div>
  );
}
