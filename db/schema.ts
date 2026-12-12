import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  objective: text("objective").notNull().default(""),
  brief: text("brief").notNull().default(""),
  status: text("status").notNull().default("idea"),
  type: text("type").notNull().default("other"),
  clientId: text("client_id"),
  coverColor: text("cover_color").notNull().default("#d9a75f"),
  startDate: text("start_date"),
  dueDate: text("due_date"),
  completedAt: text("completed_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const clients = sqliteTable("clients", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  company: text("company").notNull().default(""),
  email: text("email").notNull().default(""),
  phone: text("phone").notNull().default(""),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const boards = sqliteTable(
  "boards",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id"),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    kind: text("kind").notNull().default("freeform"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [index("boards_project_idx").on(t.projectId)],
);

export const elements = sqliteTable(
  "elements",
  {
    id: text("id").primaryKey(),
    boardId: text("board_id").notNull(),
    type: text("type").notNull(),
    x: real("x").notNull().default(0),
    y: real("y").notNull().default(0),
    width: real("width").notNull().default(240),
    height: real("height").notNull().default(160),
    rotation: real("rotation").notNull().default(0),
    zIndex: integer("z_index").notNull().default(0),
    content: text("content").notNull().default("{}"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [index("elements_board_idx").on(t.boardId)],
);

export const tasks = sqliteTable(
  "tasks",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id"),
    title: text("title").notNull(),
    notes: text("notes").notNull().default(""),
    status: text("status").notNull().default("todo"),
    priority: text("priority").notNull().default("normal"),
    dueDate: text("due_date"),
    completedAt: text("completed_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [index("tasks_project_idx").on(t.projectId)],
);

export const connections = sqliteTable(
  "connections",
  {
    id: text("id").primaryKey(),
    fromType: text("from_type").notNull(),
    fromId: text("from_id").notNull(),
    toType: text("to_type").notNull(),
    toId: text("to_id").notNull(),
    label: text("label").notNull().default(""),
    createdAt: text("created_at").notNull(),
  },
  (t) => [
    index("connections_from_idx").on(t.fromType, t.fromId),
    index("connections_to_idx").on(t.toType, t.toId),
  ],
);

export const activities = sqliteTable(
  "activities",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id"),
    boardId: text("board_id"),
    type: text("type").notNull(),
    summary: text("summary").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("activities_project_idx").on(t.projectId)],
);

export const aiMessages = sqliteTable(
  "ai_messages",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id"),
    boardId: text("board_id"),
    mode: text("mode").notNull().default("partner"),
    role: text("role").notNull(),
    content: text("content").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("ai_messages_context_idx").on(t.projectId, t.boardId)],
);

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const files = sqliteTable("files", {
  name: text("name").primaryKey(),
  mime: text("mime").notNull(),
  size: integer("size").notNull(),
  data: text("data").notNull(),
  createdAt: text("created_at").notNull(),
});

export type Project = typeof projects.$inferSelect;
export type Client = typeof clients.$inferSelect;
export type Board = typeof boards.$inferSelect;
export type BoardElement = typeof elements.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type Activity = typeof activities.$inferSelect;
export type AiMessage = typeof aiMessages.$inferSelect;
