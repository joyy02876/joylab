# JOY LAB

An AI-powered creative operating system. Local-first, single-user, built to be lived in before it is sold.

JOY LAB is a workspace for photographers, filmmakers, designers, writers and independent studios: freeform canvas, projects that hold everything together, an honest intelligence layer, and — next — a project reflection system (Project Autopsy) that turns finished work into better future work.

This repository is **v0.2.1**: the foundation and the four core experiences are working. Everything in the sidebar works. Nothing is a mockup.

## What works today

- **Home** — real command center: in-flight projects, recent boards, open tasks, activity from the database, quick capture.
- **Projects** — create, filter, edit details, statuses, deadlines, client links, boards, tasks, timeline, relationship map.
- **Canvas** — infinite pan/zoom board; notes, headings, images (local upload), links, checklists, palettes, dividers; drag, resize, inline edit, duplicate, delete, undo/redo, autosave.
- **AI Studio** — five assistant modes with project/board context; conversations persist. Click Connect Gemini once for free, model-backed chat; without a key, deterministic local board analysis still works.
- **Clients** — lightweight CRM records linked to projects.
- **Search** — ⌘K across projects, boards, tasks, clients and board element text.
- **Welcome & profile** — three-step orientation on first run (with an optional example workspace), a local profile with avatar and role, and a clear Project → Board → AI Studio flow.
- **Settings** — workspace name, theme, AI connection (test-before-save), data paths, JSON export, backup instructions, honest roadmap.
- **Your data, your choice** — local SQLite + files by default, or hosted libSQL (Turso) for a permanent serverless deployment. No account inside the app, no cloud dependency required.

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

On an empty workspace, choose **Load the example workspace** (Home or Projects) to get a small, coherent dataset: a coastal photo campaign, a brand film, a print issue, and one completed project.

### AI (optional, free with Gemini)

JOY LAB ships with a working connector for **Google Gemini**, which has a free tier and no credit card requirement.

**In the app:** open **Settings → AI model**, get a key at [Google AI Studio](https://aistudio.google.com/apikey), paste it, and press **Connect & test**. JOY LAB sends one tiny completion before saving. The key is stored in this workspace's local database and is never returned to the browser.

**Or via environment:** add to `.env.local` and restart. Environment keys take precedence and can only be changed there.

```bash
GEMINI_API_KEY=AIza...
# AI_MODEL=gemini-3.5-flash-lite   # optional
```

Any OpenAI-compatible endpoint still works:

```bash
AI_API_KEY=...
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

Models are never called automatically, and image files are not sent — only board text and captions. Local board analysis works with no key at all.

## Data

| Mode | Database | Uploaded images |
| --- | --- | --- |
| Local (default) | `./data/joylab.db` | `./data/uploads/` |
| Hosted libSQL | `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` | stored in the `files` table |

Local mode overrides its folder with `JOYLAB_DATA_DIR`. If the two Turso variables are present they take precedence and nothing touches the local filesystem.

Back up local mode by stopping the app and copying `data/`. In hosted mode use the Turso dashboard (point-in-time backups) and/or export a JSON snapshot from Settings or `GET /api/export`.

Uploads accept PNG, JPG, WEBP and GIF up to 3 MB each. That cap keeps every request under the 4.5 MB serverless body limit and images live in the database, so they survive redeploys.

## Scripts

```bash
npm run dev        # development
npm run build      # production build
npm run start      # production server
npm run db:seed    # seed the example workspace into an empty database
npm run typecheck  # strict TypeScript check (Next 16 removed `next lint`)
```

## Deployment

### Permanent URL, no server to babysit (Vercel + Turso)

Vercel's free tier gives a permanent HTTPS URL with no cold disk. Because its filesystem is ephemeral, the database and uploads move to [Turso](https://turso.tech), a hosted libSQL (SQLite-compatible) service with a free tier.

1. Create a database: `turso db create joylab` (or via the dashboard).
2. Copy `TURSO_DATABASE_URL` and a token from `turso db tokens create joylab`.
3. Import this repository into Vercel and set both variables for Production, Preview and Development.
4. Deploy. Tables are created automatically on the first request; the first visit opens the Welcome screen, where **Enter the workspace** seeds the example project set.

The schema bootstrap is idempotent, so redeploys and cold starts are safe. To copy an existing local workspace into Turso, start the app with both variables set and use the JSON export/import path, or run `POST /api/seed` on an empty hosted database.

### Local / self-hosted with a persistent disk

Without the Turso variables the app runs on a local SQLite file. Any host with a persistent volume works — this repo still ships a `Dockerfile` and `fly.toml`:

```bash
fly volumes create joylab_data --region cdg --size 1
fly deploy
```

Mount the volume at `/data` and set `JOYLAB_DATA_DIR=/data`. Do not deploy local mode to a platform with an ephemeral filesystem and expect boards to survive.

## Documents

- [PRODUCT_VISION.md](./PRODUCT_VISION.md) — why this exists and what it refuses to be
- [ARCHITECTURE.md](./ARCHITECTURE.md) — stack, data model, persistence and AI boundaries
- [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md) — what is next, in order
- [CHANGELOG.md](./CHANGELOG.md) — what changed in this version

## A note on honesty

This project deliberately contains no fake analytics, no invented integrations, no empty modules. Planned features (Project Autopsy, Story Studio, Shoot Planner, Gear Vault, automation, marketplace) are documented and labeled — not simulated in the UI.
