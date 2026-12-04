# Development Roadmap

Guiding rule: **do not polish a dashboard while boards, relationships or persistence are unreliable.** The first four experiences must be trustworthy before new modules appear.

## Phase 0 — Foundation (done)

- Inspect environment, choose stack, establish local-first architecture.
- SQLite schema, bootstrap, seed, Drizzle types.
- Design tokens, app shell, navigation, search palette, theme.
- Validation, error handling, cascade deletes, export.

## Phase 1 — Core workspace (done)

- Home command center with real data.
- Projects with statuses, clients, tasks, activity, relationship map.
- Infinite canvas: pan/zoom, notes, headings, images, links, checklists, palettes, dividers.
- Drag, resize, inline editing, duplicate, delete, undo/redo, autosave, uploads, fit view.
- Global search (⌘K) across entities and element text.
- Clients CRUD linked to projects.
- AI Studio with modes, persisted conversation, server-side context, local board analysis.
- Settings: workspace identity, data paths, export, AI consent, roadmap.

## Phase 2 — Reflection and continuity (next)

1. **Project Autopsy** — the flagship.
   - Completion flow: objective vs outcome, timeline vs plan, budget fields, creative/production evaluation, evidence uploads.
   - Deterministic scorecard inputs plus AI-assisted report when configured; explicit separation of observation, judgment and missing information.
   - Actionable improvement plan that converts into tasks, journal entries or a future template.
   - Archive of past autopsies; searchable lessons.
2. **Creative timeline** — chronological workspace view over activities, projects, boards and lessons (data already exists).
3. **Workspace knowledge graph** — extend the existing project-to-project connections into a workspace-wide visual map; manual link creation, AI-suggested links with preview/approval.
4. **Canvas continuations** — persist viewport per board, connectors/arrows between elements, groups/containers, structured templates (moodboard, storyboard, planning) that are real layouts, not labels.

## Phase 3 — Production modules

Build each as a real module with persistence, empty/loading/error states and tests, not sidebar filler:

- Story Studio + storyboard frames (data model extends elements/boards).
- Shoot Planner with shot lists and call sheets.
- Content Studio with calendar and lifecycle.
- Gear Vault and availability.
- Post Production pipeline.
- Inspiration Library (shared references, not a separate silo).
- Location Scout (map optional).
- Creative Journal (private by default).
- Finance & Budget (deterministic, auditable calculations only).
- Automation engine (triggers, conditions, actions, history, reversible).

## Phase 4 — Deeper intelligence

- Structured AI actions with preview, accept/reject, undo and activity history.
- Proactive suggestions, opt-in and quiet: "three unfinished projects share similar references — connect them?"
- Local embeddings/semantic search over the user's own library; provider-independent.
- Template marketplace and shareable production systems.
- Personal creative intelligence: patterns across projects, with evidence, never arbitrary scores.

## Phase 5 — Product hardening

- Authentication and authorization for deployed multi-user mode.
- PostgreSQL migration path and object storage.
- Responsive and accessibility audits.
- Automated tests around canvas synchronization, cascades and API validation.
- Backup/restore verification, migrations, deployment guide.
- Performance profiling of large boards.

## Explicitly deferred

Proactive AI notifications, marketplace, creative intelligence scoring and multi-user collaboration are documented and intentionally absent from the UI until the underlying data is trustworthy.
