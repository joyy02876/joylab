# Architecture

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 + a small design-token layer in `app/globals.css` |
| Database | libSQL through `@libsql/client` + Drizzle ORM — local SQLite file by default, hosted Turso when `TURSO_DATABASE_URL` is set |
| Files | Images stored in a `files` table and served through a guarded route; legacy `data/uploads` files remain readable |
| AI | Provider-independent server-side adapter for OpenAI-compatible chat completions |
| State | Server-rendered data + focused client state for the canvas and dialogs |

No client-side database. `localStorage` is used only for the theme choice and never for workspace data.

## Repository layout

```
app/
  page.tsx                    Home
  projects/                   list + project detail
  boards/                     canvas index + board editor
  ai/                         AI Studio
  clients/                    client records
  settings/                   workspace, data, roadmap
  api/                        projects, boards, elements, tasks, clients,
                              activities, search, AI, uploads, export, seed
components/                   shell, canvas, dialogs, task list, graphs, AI studio
db/
  schema.ts                   Drizzle table definitions
  client.ts                   libSQL singleton, idempotent schema bootstrap, paths
lib/
  data.ts                     read model / query layer used by pages
  schemas.ts                  Zod input validation
  ai.ts                       context builder, provider call, local analysis
  activity.ts                 activity logging
  seed.ts                     example workspace
  constants.ts / types.ts     shared vocabulary
data/                         (gitignored) database + uploads
```

## Data model

```
projects ──< boards ──< elements
   │  │
   │  ├──< tasks
   │  └──> clients          (projects.client_id)
   └──< activities
connections                  polymorphic links (project/project today; graph-ready)
ai_messages                  scoped by project_id and/or board_id
settings                     workspace key/value
```

Key decisions:

- **Elements store JSON content** (`content TEXT`). Each type (note, image, link, checklist, palette, heading, divider) has its own shape; the server validates placement and size, not the inner schema, so new element types do not require migrations for every field.
- **Coordinates are world coordinates** (float). The viewport (pan/zoom) is client-only and intentionally not persisted yet.
- **Connections are polymorphic** (`from_type/from_id/to_type/to_id`) rather than a table per relationship. The project screen derives client/board/task relationships directly; the connections table is used for project-to-project links and is ready for a workspace graph.
- **Activity is append-only** and powers Home, project timelines and future autopsies.
- **Deletes cascade explicitly** in transactions. There are no fragile FK constraints assumed; deleting a project removes its boards, elements, tasks, activities and AI messages.

## Persistence on the canvas

The canvas is a client editor over a server-owned element list.

1. The board page loads the bundle server-side and passes elements to the client.
2. Every structural change updates local state immediately.
3. A debounced (700 ms) `PUT /api/boards/[id]/elements` replaces the board's elements in one transaction.
4. Save state is explicit in the UI: *Editing… / Saving… / All changes saved / Save failed — retry*.
5. Undo/redo is a local snapshot stack grouped by pauses (~650 ms), then persisted by the same sync path.

Bulk replacement is the right first strategy for a single-user local app: it is simple, recovers from partial edits, and avoids per-drag chatter. A multi-user version would move to element-level PATCH with version checks.

## AI boundaries

- Configuration comes only from server environment variables. No key is exposed to the client.
- Context is assembled server-side from the attachment (project and/or board): brief, boards, tasks, recent activity, board element text.
- The user presses send; nothing is called automatically.
- Images are not uploaded to the model. Only textual captions and URLs in the workspace context are shared.
- Conversations are stored in `ai_messages` scoped to the project/board.
- `POST /api/ai/insights` is **not** AI: a deterministic analyzer over saved elements (missing captions, duplicate URLs, structural gaps, empty notes). It always works and is labeled as local.
- AI responses are suggestions only. There is no silent board mutation. Consequential action previews are a later phase.

## Security posture

- Single-user local deployment: no auth in v0.1.0. Do not expose it to the internet as-is.
- Uploads: MIME allowlist (PNG/JPEG/WEBP/GIF), 15 MB cap, server-generated filenames, no SVG.
- Files are served by exact allowlisted filename patterns from a fixed directory.
- Link `href`s are sanitized to http/https before rendering.
- All write endpoints validate bodies with Zod.
- Search uses parameterized SQL via Drizzle; LIKE wildcards are stripped from user input.

## Deployment path

Same code supports local development, private local use, self-hosting and future multi-user cloud:

- **Now:** `next dev` / `next start` on macOS with `./data` (libSQL `file:` URL).
- **Permanent serverless:** Vercel + Turso; set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`, schema bootstraps itself, uploads live in the `files` table (3 MB per image).
- **Self-host:** Node server + persistent volume, `JOYLAB_DATA_DIR` pointing at it.
- **Production multi-user (future):** add authentication/authorization, consider PostgreSQL for heavier concurrency, move uploads to object storage, add element-level versioning. The read/write layer is already isolated in `lib/data.ts` and route handlers.

## Known limitations (intentional)

- Viewport position is not saved per board.
- No structured board templates yet; `kind` is a label on a freeform board.
- No canvas connectors/arrows yet, although the data model has connections.
- Project Autopsy has no UI yet; the data model already supports activities and future reviews.
- AI does not propose applyable structured actions yet; it produces text.
- Uploads are capped at 3 MB because serverless request bodies cap at 4.5 MB and base64 storage adds ~33%.
- The legacy disk fallback in `/api/files/[name]` references `UPLOAD_DIR`; harmless locally, unused on Vercel.
