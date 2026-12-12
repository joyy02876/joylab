import { z } from "zod";

const statusValues = ["idea", "active", "review", "paused", "completed", "archived"] as const;
const typeValues = ["photography", "film", "design", "content", "writing", "other"] as const;
const kindValues = ["freeform", "moodboard", "storyboard", "research", "planning"] as const;
const taskStatusValues = ["todo", "doing", "done"] as const;
const priorityValues = ["low", "normal", "high"] as const;
const elementTypeValues = ["note", "heading", "image", "link", "checklist", "palette", "divider"] as const;

const optionalDate = z
  .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(""), z.null()])
  .optional()
  .transform((v) => (v ? v : null));

export const projectCreateSchema = z.object({
  title: z.string().trim().min(1, "A title is required").max(200),
  description: z.string().max(5000).optional().default(""),
  objective: z.string().max(5000).optional().default(""),
  brief: z.string().max(20000).optional().default(""),
  status: z.enum(statusValues).optional().default("idea"),
  type: z.enum(typeValues).optional().default("other"),
  clientId: z.string().max(80).nullable().optional(),
  coverColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional()
    .default("#d9a75f"),
  dueDate: optionalDate,
  startDate: optionalDate,
});

export const projectUpdateSchema = projectCreateSchema.partial();

export const clientCreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  company: z.string().max(200).optional().default(""),
  email: z.string().max(200).optional().default(""),
  phone: z.string().max(80).optional().default(""),
  notes: z.string().max(5000).optional().default(""),
});

export const clientUpdateSchema = clientCreateSchema.partial();

export const boardCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional().default(""),
  kind: z.enum(kindValues).optional().default("freeform"),
  projectId: z.string().max(80).nullable().optional(),
});

export const boardUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  kind: z.enum(kindValues).optional(),
  projectId: z.string().max(80).nullable().optional(),
});

export const taskCreateSchema = z.object({
  title: z.string().trim().min(1).max(300),
  notes: z.string().max(5000).optional().default(""),
  projectId: z.string().max(80).nullable().optional(),
  status: z.enum(taskStatusValues).optional().default("todo"),
  priority: z.enum(priorityValues).optional().default("normal"),
  dueDate: optionalDate,
});

export const taskUpdateSchema = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  notes: z.string().max(5000).optional(),
  projectId: z.string().max(80).nullable().optional(),
  status: z.enum(taskStatusValues).optional(),
  priority: z.enum(priorityValues).optional(),
  dueDate: optionalDate,
});

export const elementSchema = z.object({
  id: z.string().min(1).max(80),
  type: z.enum(elementTypeValues),
  x: z.number().finite().min(-100000).max(100000),
  y: z.number().finite().min(-100000).max(100000),
  width: z.number().finite().min(80).max(4000),
  height: z.number().finite().min(40).max(4000),
  rotation: z.number().finite().min(-15).max(15).optional().default(0),
  zIndex: z.number().int().min(0).max(100000).optional().default(0),
  content: z.record(z.string(), z.unknown()).optional().default({}),
});

export const elementsSyncSchema = z.object({
  elements: z.array(elementSchema).max(500),
});

export const aiChatSchema = z.object({
  mode: z.enum(["partner", "organizer", "story", "production", "analyst"]).default("partner"),
  message: z.string().trim().min(1).max(6000),
  projectId: z.string().max(80).nullable().optional(),
  boardId: z.string().max(80).nullable().optional(),
});

export const settingsSchema = z.object({
  workspaceName: z.string().trim().min(1).max(120),
});

export const aiConnectSchema = z.object({
  apiKey: z.string().trim().min(20, "That does not look like a key").max(400),
  model: z.string().trim().max(120).optional(),
});

export const profileSchema = z.object({
  name: z.string().trim().max(120).optional(),
  role: z.string().trim().max(80).optional(),
  onboarded: z.boolean().optional(),
});
