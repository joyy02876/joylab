export type ElementType =
  | "note"
  | "heading"
  | "image"
  | "link"
  | "checklist"
  | "palette"
  | "divider";

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ElementContent {
  text?: string;
  level?: number;
  src?: string;
  caption?: string;
  url?: string;
  title?: string;
  description?: string;
  items?: ChecklistItem[];
  colors?: string[];
  label?: string;
  align?: "left" | "center";
}

export interface BoardElementDTO {
  id: string;
  boardId: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  content: ElementContent;
}

export interface ProjectSummary {
  id: string;
  title: string;
  description: string;
  status: string;
  type: string;
  coverColor: string;
  dueDate: string | null;
  updatedAt: string;
  createdAt: string;
  clientId: string | null;
  clientName: string | null;
  boardCount: number;
  openTaskCount: number;
  taskCount: number;
}

export interface ConnectionNode {
  id: string;
  kind: "project" | "client" | "board" | "task" | "lesson";
  label: string;
  sublabel?: string;
  href?: string;
  x: number;
  y: number;
}

export interface ConnectionEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
}

export interface SearchResults {
  projects: { id: string; title: string; status: string; type: string }[];
  boards: { id: string; title: string; projectId: string | null; projectTitle: string | null }[];
  tasks: { id: string; title: string; projectId: string | null; status: string }[];
  clients: { id: string; name: string; company: string }[];
  elements: { id: string; boardId: string; boardTitle: string; type: string; text: string }[];
}

export type AiProvider = "gemini" | "openai" | "custom";

export interface AiConfigStatus {
  configured: boolean;
  provider: AiProvider;
  baseUrl: string;
  model: string;
  source: "env" | "database" | "none";
  keyHint: string;
}
