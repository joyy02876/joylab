export const PROJECT_STATUSES = [
  { value: "idea", label: "Idea" },
  { value: "active", label: "In progress" },
  { value: "review", label: "In review" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
] as const;

export const PROJECT_TYPES = [
  { value: "photography", label: "Photography" },
  { value: "film", label: "Film" },
  { value: "design", label: "Design" },
  { value: "content", label: "Content" },
  { value: "writing", label: "Writing" },
  { value: "other", label: "Other" },
] as const;

export const BOARD_KINDS = [
  { value: "freeform", label: "Freeform" },
  { value: "moodboard", label: "Moodboard" },
  { value: "storyboard", label: "Storyboard" },
  { value: "research", label: "Research" },
  { value: "planning", label: "Planning" },
] as const;

export const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number]["value"];
export type ProjectType = (typeof PROJECT_TYPES)[number]["value"];
export type BoardKind = (typeof BOARD_KINDS)[number]["value"];

export function statusLabel(value: string): string {
  return PROJECT_STATUSES.find((s) => s.value === value)?.label ?? value;
}

export function typeLabel(value: string): string {
  return PROJECT_TYPES.find((s) => s.value === value)?.label ?? value;
}

export function boardKindLabel(value: string): string {
  return BOARD_KINDS.find((s) => s.value === value)?.label ?? value;
}

export function relativeDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Date.now() - date.getTime();
  const abs = Math.abs(diff);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (abs < minute) return "just now";
  if (abs < hour) return `${Math.round(abs / minute)}m ${diff > 0 ? "ago" : "from now"}`;
  if (abs < day) return `${Math.round(abs / hour)}h ${diff > 0 ? "ago" : "from now"}`;
  if (abs < 7 * day) return `${Math.round(abs / day)}d ${diff > 0 ? "ago" : "from now"}`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function isOverdue(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return false;
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end.getTime() < Date.now();
}
