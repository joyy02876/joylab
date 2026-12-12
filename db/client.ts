import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

export const DATA_DIR =
  process.env.JOYLAB_DATA_DIR && process.env.JOYLAB_DATA_DIR.length > 0
    ? path.resolve(process.env.JOYLAB_DATA_DIR)
    : path.join(process.cwd(), "data");

export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
export const DB_PATH = path.join(DATA_DIR, "joylab.db");

const remoteUrl = process.env.TURSO_DATABASE_URL?.trim();
const remoteToken = process.env.TURSO_AUTH_TOKEN?.trim();

export const REMOTE_DATABASE = Boolean(remoteUrl);
export const DATABASE_URL = remoteUrl
  ? remoteUrl.replace(/^libsql:\/\//, "https://")
  : `file:${DB_PATH}`;
export const DATABASE_LABEL = REMOTE_DATABASE ? "Turso (hosted libSQL)" : "Local SQLite file";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  objective TEXT NOT NULL DEFAULT '',
  brief TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'idea',
  type TEXT NOT NULL DEFAULT 'other',
  client_id TEXT,
  cover_color TEXT NOT NULL DEFAULT '#d9a75f',
  start_date TEXT,
  due_date TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS boards (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT 'freeform',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS boards_project_idx ON boards (project_id);
CREATE TABLE IF NOT EXISTS elements (
  id TEXT PRIMARY KEY,
  board_id TEXT NOT NULL,
  type TEXT NOT NULL,
  x REAL NOT NULL DEFAULT 0,
  y REAL NOT NULL DEFAULT 0,
  width REAL NOT NULL DEFAULT 240,
  height REAL NOT NULL DEFAULT 160,
  rotation REAL NOT NULL DEFAULT 0,
  z_index INTEGER NOT NULL DEFAULT 0,
  content TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS elements_board_idx ON elements (board_id);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  title TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'todo',
  priority TEXT NOT NULL DEFAULT 'normal',
  due_date TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS tasks_project_idx ON tasks (project_id);
CREATE TABLE IF NOT EXISTS connections (
  id TEXT PRIMARY KEY,
  from_type TEXT NOT NULL,
  from_id TEXT NOT NULL,
  to_type TEXT NOT NULL,
  to_id TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS connections_from_idx ON connections (from_type, from_id);
CREATE INDEX IF NOT EXISTS connections_to_idx ON connections (to_type, to_id);
CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  board_id TEXT,
  type TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS activities_project_idx ON activities (project_id);
CREATE TABLE IF NOT EXISTS ai_messages (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  board_id TEXT,
  mode TEXT NOT NULL DEFAULT 'partner',
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ai_messages_context_idx ON ai_messages (project_id, board_id);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS files (
  name TEXT PRIMARY KEY,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`;

type Db = LibSQLDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __joylabDb?: Db;
  __joylabClient?: Client;
  __joylabSchema?: Promise<void>;
};

function getClient(): Client {
  if (!globalForDb.__joylabClient) {
    if (!REMOTE_DATABASE) fs.mkdirSync(DATA_DIR, { recursive: true });
    globalForDb.__joylabClient = createClient({
      url: DATABASE_URL,
      authToken: remoteToken || undefined,
    });
  }
  return globalForDb.__joylabClient;
}

export function getDb(): Db {
  if (!globalForDb.__joylabDb) {
    globalForDb.__joylabDb = drizzle(getClient(), { schema });
  }
  return globalForDb.__joylabDb;
}

function splitStatements(sqlText: string): string[] {
  return sqlText
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
}

export async function ensureSchema(): Promise<void> {
  if (!globalForDb.__joylabSchema) {
    globalForDb.__joylabSchema = (async () => {
      await getClient().batch(splitStatements(SCHEMA_SQL), "write");
    })();
  }
  try {
    await globalForDb.__joylabSchema;
  } catch (error) {
    globalForDb.__joylabSchema = undefined;
    throw error;
  }
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(): string {
  return crypto.randomUUID();
}
