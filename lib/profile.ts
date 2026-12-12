import { getSetting } from "@/lib/data";

export interface LocalProfile {
  name: string;
  role: string;
  initials: string;
  onboarded: boolean;
}

export function initialsFor(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "";
  const letters = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0];
  return letters.toUpperCase();
}

export async function getProfile(): Promise<LocalProfile> {
  const name = (await getSetting("profileName", "")).trim();
  return {
    name,
    role: (await getSetting("profileRole", "")).trim(),
    initials: initialsFor(name),
    onboarded: (await getSetting("onboarded", "")) === "1",
  };
}
