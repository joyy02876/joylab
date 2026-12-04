"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const [light, setLight] = useState(false);

  useEffect(() => {
    setLight(document.documentElement.classList.contains("light"));
  }, []);

  const toggle = () => {
    const next = !light;
    setLight(next);
    document.documentElement.classList.toggle("light", next);
    try {
      localStorage.setItem("joylab-theme", next ? "light" : "dark");
    } catch {
      // storage can be unavailable; the theme still applies for this session
    }
  };

  return (
    <button className="icon-btn" onClick={toggle} aria-label={light ? "Switch to dark theme" : "Switch to light theme"}>
      {light ? <Moon size={15} /> : <Sun size={15} />}
    </button>
  );
}
