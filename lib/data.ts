import { and, asc, desc, eq, isNull, like, or, sql } from "drizzle-orm";
import { ensureSchema, getDb } from "@/db/client";
import {
  activities,
  aiMessages,
  boards,
  clients,
  connections,
  elements,
  projects,
  settings,
  tasks,
} from "@/db/schema";
import type {
  BoardElementDTO,
  ConnectionEdge,
  ConnectionNode,
  ElementContent,
  ElementType,
  ProjectSummary,
  SearchResults,
} from "./types";

function parseContent(raw: string): ElementContent {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed as ElementContent;
  } catch {
    // fall through to empty content
  }
  return {};
}

export function elementPlainText(type: string, content: ElementContent): string {
  switch (type) {
    case "heading":
    case "note":
      return content.text ?? "";
    case "image":
      return [content.caption, content.src].filter(Boolean).join(" ");
    case "link":
      return [content.title, content.url, content.description].filter(Boolean).join(" ");
    case "checklist":
      return [content.title, ...(content.items ?? []).map((i) => i.text)].filter(Boolean).join(" ");
    case "palette":
      return [content.title, ...(content.colors ?? [])].filter(Boolean).join(" ");
    case "divider":
      return content.label ?? "";
    default:
      return "";
  }
}

function escapeLike(value: string): string {
  return value.replace(/[%_]/g, " ").trim();
}

export async function listClients() {
  await ensureSchema();
  return getDb().select().from(clients).orderBy(asc(clients.name)).all();
}

export async function getClient(id: string) {
  await ensureSchema();
  return (await getDb().select().from(clients).where(eq(clients.id, id)).get()) ?? null;
}

export async function listProjects(
  options: { q?: string; status?: string; type?: string } = {},
): Promise<ProjectSummary[]> {
  await ensureSchema();
  const db = getDb();
  const conditions = [];
  if (options.q) {
    const pattern = `%${escapeLike(options.q.toLowerCase())}%`;
    conditions.push(
      or(
        like(sql`lower(${projects.title})`, pattern),
        like(sql`lower(${projects.description})`, pattern),
        like(sql`lower(${projects.objective})`, pattern),
      ),
    );
  }
  if (options.status && options.status !== "all") {
    conditions.push(eq(projects.status, options.status));
  }
  if (options.type && options.type !== "all") {
    conditions.push(eq(projects.type, options.type));
  }

  const rows = await db
    .select({
      id: projects.id,
      title: projects.title,
      description: projects.description,
      status: projects.status,
      type: projects.type,
      coverColor: projects.coverColor,
      dueDate: projects.dueDate,
      updatedAt: projects.updatedAt,
      createdAt: projects.createdAt,
      clientId: projects.clientId,
      clientName: clients.name,
    })
    .from(projects)
    .leftJoin(clients, eq(projects.clientId, clients.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(projects.updatedAt))
    .all();

  const boardRows = await db
    .select({ projectId: boards.projectId, c: sql<number>`count(*)` })
    .from(boards)
    .groupBy(boards.projectId)
    .all();
  const boardCounts = new Map(boardRows.map((r) => [r.projectId, Number(r.c)]));
  const taskRows = await db
    .select({
      projectId: tasks.projectId,
      c: sql<number>`count(*)`,
      open: sql<number>`sum(case when status != 'done' then 1 else 0 end)`,
    })
    .from(tasks)
    .groupBy(tasks.projectId)
    .all();
  const taskCounts = new Map(
    taskRows.map((r) => [r.projectId, { total: Number(r.c), open: Number(r.open ?? 0) }]),
  );

  return rows.map((r) => ({
    ...r,
    boardCount: boardCounts.get(r.id) ?? 0,
    taskCount: taskCounts.get(r.id)?.total ?? 0,
    openTaskCount: taskCounts.get(r.id)?.open ?? 0,
  }));
}

export async function getProjectBundle(id: string) {
  await ensureSchema();
  const db = getDb();
  const project = await db.select().from(projects).where(eq(projects.id, id)).get();
  if (!project) return null;
  const client = project.clientId
    ? ((await db.select().from(clients).where(eq(clients.id, project.clientId)).get()) ?? null)
    : null;
  const projectBoards = await db
    .select()
    .from(boards)
    .where(eq(boards.projectId, id))
    .orderBy(desc(boards.updatedAt))
    .all();
  const projectTasks = await db
    .select()
    .from(tasks)
    .where(eq(tasks.projectId, id))
    .orderBy(
      sql`case when ${tasks.status} = 'done' then 1 else 0 end`,
      asc(tasks.dueDate),
      desc(tasks.createdAt),
    )
    .all();
  const projectActivities = await db
    .select()
    .from(activities)
    .where(eq(activities.projectId, id))
    .orderBy(desc(activities.createdAt))
    .limit(30)
    .all();
  const elementRows = await db
    .select({ boardId: elements.boardId, c: sql<number>`count(*)` })
    .from(elements)
    .groupBy(elements.boardId)
    .all();
  const elementCounts = new Map(elementRows.map((r) => [r.boardId, Number(r.c)]));

  const relatedRows = await db
    .select()
    .from(connections)
    .where(
      or(
        and(eq(connections.fromType, "project"), eq(connections.fromId, id)),
        and(eq(connections.toType, "project"), eq(connections.toId, id)),
      ),
    )
    .all();
  const relatedProjects: { id: string; title: string; status: string; label: string }[] = [];
  for (const row of relatedRows) {
    const otherId = row.fromType === "project" && row.fromId === id ? row.toId : row.fromId;
    if (otherId === id) continue;
    const other = await db
      .select({ id: projects.id, title: projects.title, status: projects.status })
      .from(projects)
      .where(eq(projects.id, otherId))
      .get();
    if (other) relatedProjects.push({ ...other, label: row.label });
  }

  return {
    project,
    client,
    boards: projectBoards.map((b) => ({ ...b, elementCount: elementCounts.get(b.id) ?? 0 })),
    tasks: projectTasks,
    activities: projectActivities,
    relatedProjects,
  };
}

export async function listBoards(projectId?: string) {
  await ensureSchema();
  const db = getDb();
  const rows = await db
    .select({
      id: boards.id,
      title: boards.title,
      description: boards.description,
      kind: boards.kind,
      projectId: boards.projectId,
      createdAt: boards.createdAt,
      updatedAt: boards.updatedAt,
      projectTitle: projects.title,
      projectColor: projects.coverColor,
    })
    .from(boards)
    .leftJoin(projects, eq(boards.projectId, projects.id))
    .where(projectId ? eq(boards.projectId, projectId) : undefined)
    .orderBy(desc(boards.updatedAt))
    .all();
  const elementRows = await db
    .select({ boardId: elements.boardId, c: sql<number>`count(*)` })
    .from(elements)
    .groupBy(elements.boardId)
    .all();
  const counts = new Map(elementRows.map((r) => [r.boardId, Number(r.c)]));
  return rows.map((r) => ({ ...r, elementCount: counts.get(r.id) ?? 0 }));
}

export async function getBoardBundle(id: string) {
  await ensureSchema();
  const db = getDb();
  const board = await db.select().from(boards).where(eq(boards.id, id)).get();
  if (!board) return null;
  const project = board.projectId
    ? ((await db.select().from(projects).where(eq(projects.id, board.projectId)).get()) ?? null)
    : null;
  const rows = await db
    .select()
    .from(elements)
    .where(eq(elements.boardId, id))
    .orderBy(asc(elements.zIndex), asc(elements.createdAt))
    .all();
  const mapped: BoardElementDTO[] = rows.map((r) => ({
    id: r.id,
    boardId: r.boardId,
    type: r.type as ElementType,
    x: r.x,
    y: r.y,
    width: r.width,
    height: r.height,
    rotation: r.rotation,
    zIndex: r.zIndex,
    content: parseContent(r.content),
  }));
  return { board, project, elements: mapped };
}

export async function listTasks(options: { status?: string; projectId?: string } = {}) {
  await ensureSchema();
  const db = getDb();
  const conditions = [];
  if (options.status && options.status !== "all") conditions.push(eq(tasks.status, options.status));
  if (options.projectId) conditions.push(eq(tasks.projectId, options.projectId));
  return db
    .select({
      id: tasks.id,
      title: tasks.title,
      notes: tasks.notes,
      status: tasks.status,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
      projectId: tasks.projectId,
      completedAt: tasks.completedAt,
      createdAt: tasks.createdAt,
      updatedAt: tasks.updatedAt,
      projectTitle: projects.title,
    })
    .from(tasks)
    .leftJoin(projects, eq(tasks.projectId, projects.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(tasks.status), asc(tasks.dueDate), desc(tasks.updatedAt))
    .all();
}

export async function getHomeData() {
  await ensureSchema();
  const db = getDb();
  const projectRows = await listProjects();
  const activeProjects = projectRows.filter((p) => ["active", "idea", "review"].includes(p.status));
  const recentBoards = (await listBoards()).slice(0, 5);
  const openTasks = (await listTasks({ status: "todo" }))
    .sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    })
    .slice(0, 6);
  const recentActivity = await db
    .select()
    .from(activities)
    .orderBy(desc(activities.createdAt))
    .limit(8)
    .all();
  const projectTitles = new Map(projectRows.map((p) => [p.id, p.title]));
  const boardTotal = await db.select({ c: sql<number>`count(*)` }).from(boards).get();
  const elementTotal = await db.select({ c: sql<number>`count(*)` }).from(elements).get();
  const stats = {
    projects: projectRows.length,
    active: projectRows.filter((p) => p.status === "active").length,
    completed: projectRows.filter((p) => p.status === "completed").length,
    boards: boardTotal?.c ?? 0,
    openTasks: openTasks.length,
    elements: elementTotal?.c ?? 0,
  };
  return {
    activeProjects: activeProjects.slice(0, 4),
    recentBoards,
    openTasks,
    recentActivity: recentActivity.map((a) => ({
      ...a,
      projectTitle: a.projectId ? (projectTitles.get(a.projectId) ?? null) : null,
    })),
    stats: { ...stats, boards: Number(stats.boards), elements: Number(stats.elements) },
  };
}

export async function getProjectConnections(
  projectId: string,
): Promise<{ nodes: ConnectionNode[]; edges: ConnectionEdge[] }> {
  const bundle = await getProjectBundle(projectId);
  if (!bundle) return { nodes: [], edges: [] };
  const nodes: ConnectionNode[] = [];
  const edges: ConnectionEdge[] = [];
  const projectNodeId = `project:${bundle.project.id}`;
  nodes.push({
    id: projectNodeId,
    kind: "project",
    label: bundle.project.title,
    sublabel: bundle.project.status,
    x: 0,
    y: 0,
  });
  if (bundle.client) {
    const id = `client:${bundle.client.id}`;
    nodes.push({
      id,
      kind: "client",
      label: bundle.client.name,
      sublabel: bundle.client.company || "Client",
      x: 0,
      y: 0,
    });
    edges.push({ id: `e-${id}`, from: projectNodeId, to: id, label: "client of" });
  }
  for (const board of bundle.boards) {
    const id = `board:${board.id}`;
    nodes.push({
      id,
      kind: "board",
      label: board.title,
      sublabel: `${board.elementCount} elements`,
      href: `/boards/${board.id}`,
      x: 0,
      y: 0,
    });
    edges.push({ id: `e-${id}`, from: projectNodeId, to: id, label: "board" });
  }
  for (const task of bundle.tasks.slice(0, 8)) {
    const id = `task:${task.id}`;
    nodes.push({
      id,
      kind: "task",
      label: task.title,
      sublabel: task.status,
      x: 0,
      y: 0,
    });
    edges.push({ id: `e-${id}`, from: projectNodeId, to: id, label: "task" });
  }
  return { nodes, edges };
}

export async function searchAll(query: string): Promise<SearchResults> {
  const q = escapeLike(query);
  if (!q) {
    return { projects: [], boards: [], tasks: [], clients: [], elements: [] };
  }
  await ensureSchema();
  const db = getDb();
  const pattern = `%${q.toLowerCase()}%`;
  const projectRows = await db
    .select({ id: projects.id, title: projects.title, status: projects.status, type: projects.type })
    .from(projects)
    .where(or(like(sql`lower(${projects.title})`, pattern), like(sql`lower(${projects.description})`, pattern)))
    .limit(5)
    .all();
  const boardRows = await db
    .select({
      id: boards.id,
      title: boards.title,
      projectId: boards.projectId,
      projectTitle: projects.title,
    })
    .from(boards)
    .leftJoin(projects, eq(boards.projectId, projects.id))
    .where(like(sql`lower(${boards.title})`, pattern))
    .limit(5)
    .all();
  const taskRows = await db
    .select({ id: tasks.id, title: tasks.title, projectId: tasks.projectId, status: tasks.status })
    .from(tasks)
    .where(like(sql`lower(${tasks.title})`, pattern))
    .limit(5)
    .all();
  const clientRows = await db
    .select({ id: clients.id, name: clients.name, company: clients.company })
    .from(clients)
    .where(or(like(sql`lower(${clients.name})`, pattern), like(sql`lower(${clients.company})`, pattern)))
    .limit(5)
    .all();
  const elementRows = await db
    .select({
      id: elements.id,
      boardId: elements.boardId,
      type: elements.type,
      content: elements.content,
      boardTitle: boards.title,
    })
    .from(elements)
    .innerJoin(boards, eq(elements.boardId, boards.id))
    .where(like(sql`lower(${elements.content})`, pattern))
    .limit(8)
    .all();
  return {
    projects: projectRows,
    boards: boardRows,
    tasks: taskRows,
    clients: clientRows,
    elements: elementRows.map((e) => ({
      id: e.id,
      boardId: e.boardId,
      boardTitle: e.boardTitle,
      type: e.type,
      text: elementPlainText(e.type, parseContent(e.content)).slice(0, 140),
    })),
  };
}

export async function listAiMessages(projectId?: string | null, boardId?: string | null) {
  await ensureSchema();
  const db = getDb();
  let where;
  if (boardId) where = eq(aiMessages.boardId, boardId);
  else if (projectId) where = and(eq(aiMessages.projectId, projectId), isNull(aiMessages.boardId));
  else where = and(isNull(aiMessages.projectId), isNull(aiMessages.boardId));
  return db.select().from(aiMessages).where(where).orderBy(asc(aiMessages.createdAt)).limit(200).all();
}

export async function getSetting(key: string, fallback: string): Promise<string> {
  await ensureSchema();
  const row = await getDb().select().from(settings).where(eq(settings.key, key)).get();
  return row?.value ?? fallback;
}

export async function setSetting(key: string, value: string) {
  await ensureSchema();
  await getDb()
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } })
    .run();
}

export async function getWorkspaceStats() {
  await ensureSchema();
  const db = getDb();
  const count = async (
    table:
      | typeof projects
      | typeof boards
      | typeof elements
      | typeof tasks
      | typeof clients
      | typeof activities
      | typeof connections,
  ) => Number((await db.select({ c: sql<number>`count(*)` }).from(table).get())?.c ?? 0);
  return {
    projects: await count(projects),
    boards: await count(boards),
    elements: await count(elements),
    tasks: await count(tasks),
    clients: await count(clients),
    activities: await count(activities),
    connections: await count(connections),
  };
}

export async function getExportData() {
  await ensureSchema();
  const db = getDb();
  const [projectRows, clientRows, boardRows, elementRows, taskRows, connectionRows, activityRows, messageRows, settingRows] =
    await Promise.all([
      db.select().from(projects).all(),
      db.select().from(clients).all(),
      db.select().from(boards).all(),
      db.select().from(elements).all(),
      db.select().from(tasks).all(),
      db.select().from(connections).all(),
      db.select().from(activities).all(),
      db.select().from(aiMessages).all(),
      db.select().from(settings).all(),
    ]);
  return {
    exportedAt: new Date().toISOString(),
    projects: projectRows,
    clients: clientRows,
    boards: boardRows,
    elements: elementRows,
    tasks: taskRows,
    connections: connectionRows,
    activities: activityRows,
    aiMessages: messageRows,
    settings: settingRows,
  };
}
