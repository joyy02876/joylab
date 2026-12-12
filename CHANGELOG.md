# Changelog

## 0.2.0 — 2026-12-04

### Added

- **Working Gemini connector.** Free Gemini API keys can be connected from **Settings → AI model** or the AI Studio banner. The key is tested with a real completion before saving, stored server-side in the local database, never returned to the browser, and can be disconnected in one click. `GEMINI_API_KEY`, `AI_API_KEY` and OpenAI-compatible endpoints still work through the environment.
- **Welcome / orientation page** at `/welcome`, shown once on first run. Explains the Project → Board → AI Studio model, captures name and role, and can load the example workspace. Reopenable later as a tour.
- **Local profile** (`/profile`) with name, role and generated initials, shown in the sidebar; no account or email.
- **Clearer flow:** sidebar and command palette now say **Boards** instead of Canvas; Home greets you by name and shows a compact “How it flows” strip; quick capture says **Create project**; AI Studio links directly to connecting a model.

### Changed

- AI status now reports provider, model, key hint and whether the key comes from the environment or the workspace database.
- Unconfigured AI copy points at the free Gemini path instead of an OpenAI-only env snippet.
- Home's “What JOY LAB does” no longer lists the unbuilt Autopsy module.

## 0.1.0 — 2026-12-04

First working foundation. This is not a mockup: every visible control performs a real action and persists.

### Added

- Local-first Next.js application shell with editorial dark/light design, responsive sidebar, command palette (⌘K), and AI status.
- SQLite database (Drizzle + better-sqlite3) with idempotent bootstrap, WAL mode, and a coherent relational model: projects, clients, boards, elements, tasks, connections, activities, AI messages, settings.
- **Home**: in-flight projects, open tasks, boards, element counts, activity feed, quick capture that creates a real project.
- **Projects**: list with status and text filters; create/edit dialogs; status changes with completion timestamp; delete with cascade; brief/objective; boards; tasks; timeline; relationship map; related projects.
- **Canvas**: infinite pan/zoom board with dot grid; note, heading, image upload, link, checklist, palette and divider elements; drag, resize, inline edit, duplicate, delete, z-order; undo/redo; debounced autosave with visible save states and retry; fit view; zoom controls; empty state.
- **AI Studio**: five modes (Creative Partner, Board Organizer, Story Consultant, Production Assistant, Creative Analyst); project/board context assembled server-side; persisted conversations; clear not-configured state; deterministic local board analysis that runs without any model.
- **Clients**: create, edit, delete and link to projects.
- **Settings**: workspace name, appearance, AI provider status and privacy explanation, data paths, JSON export, backup instructions, honest roadmap.
- **Search**: cross-entity search including board element text.
- **Example workspace**: four projects (photography, film, print, completed editorial), five boards, 28 elements, twelve tasks, clients, connections and historical activity.
- Product documents: vision, architecture, roadmap, changelog.

### Technical

- Zod validation on all write endpoints; explicit transactional cascade deletes.
- Upload allowlist (PNG/JPEG/WEBP/GIF, 15 MB), generated filenames, guarded file route, no SVG.
- Server-only AI keys; OpenAI-compatible provider; image files never sent to the model.
- Timeout and readable errors on model requests.
- `npm run db:seed` refuses to run against a workspace that already has projects, matching the seed API.
- Turbopack root pinned to the project directory so the dev server does not scan the home folder.

### Fixed

- Dialogs render through a document portal, so modals opened from animated page headers are no longer positioned inside the header or painted behind the project grid.
- Entrance animations no longer retain a transform, removing stray stacking contexts and fixed-position containing blocks.
- Create/edit dialogs start from a clean draft each time they open; Cancel discards earlier input.
- Canvas resize handle sits inside the card and above its content, so pointer events reach it reliably.
- Mobile-only sidebar controls are hidden on desktop (specificity fix).
- Added an app icon, removing the /favicon.ico 404.

### Known limitations

- No authentication (intended for local use).
- Viewport position is not persisted per board.
- No canvas connectors yet; board `kind` is descriptive, not a structured template.
- Project Autopsy UI is not built. The completion flow and archive are the next milestone.
- AI returns text suggestions only; structured, applyable actions come later.
- `next build` warns about whole-project tracing from the dynamic upload path; harmless for local/Node deployment, revisit for standalone packaging.
