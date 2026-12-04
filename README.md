# JOY LAB

An AI-powered creative operating system. Local-first, single-user, built to be lived in before it is sold.

JOY LAB is a workspace for photographers, filmmakers, designers, writers and independent studios: freeform canvas, projects that hold everything together, an honest intelligence layer, and — next — a project reflection system (Project Autopsy) that turns finished work into better future work.

This repository is **v0.1.0**: the foundation and the four core experiences are working. Everything in the sidebar works. Nothing is a mockup.

## What works today

- **Home** — real command center: in-flight projects, recent boards, open tasks, activity from the database, quick capture.
- **Projects** — create, filter, edit details, statuses, deadlines, client links, boards, tasks, timeline, relationship map.
- **Canvas** — infinite pan/zoom board; notes, headings, images (local upload), links, checklists, palettes, dividers; drag, resize, inline edit, duplicate, delete, undo/redo, autosave.
- **AI Studio** — five assistant modes with project/board context; conversations persist. Without an API key, a deterministic local board analysis still works.
- **Clients** — lightweight CRM records linked to projects.
- **Search** — ⌘K across projects, boards, tasks, clients and board element text.
- **Settings** — workspace name, theme, AI consent/status, data paths, JSON export, backup instructions, honest roadmap.
- **Local data** — SQLite + files on disk. No account, no cloud dependency.

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

On an empty workspace, choose **Load the example workspace** (Home or Projects) to get a small, coherent dataset: a coastal photo campaign, a brand film, a print issue, and one completed project.

### Optional AI

Copy `.env.example` to `.env.local` and add an OpenAI-compatible key:

```bash
AI_API_KEY=sk-...
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

Restart the dev server. Keys stay on the server; they are never shipped to the browser. Models are never called automatically, and image files are not sent — only board text and captions.

## Data

| What | Where |
| --- | --- |
| SQLite database | `./data/joylab.db` |
| Uploaded images | `./data/uploads/` |
| Override location | `JOYLAB_DATA_DIR` env var |

Back up by stopping the app and copying `data/`. Export a JSON snapshot from Settings or `GET /api/export`.

## Scripts

```bash
npm run dev        # development
npm run build      # production build
npm run start      # production server
npm run db:seed    # seed the example workspace into an empty database
npm run typecheck  # strict TypeScript check (Next 16 removed `next lint`)
```

## Deployment

The app is a standard Next.js server with a persistent filesystem requirement (SQLite + uploads). Any host with a persistent volume works — a small Fly.io machine with a volume mounted at `/data` plus `JOYLAB_DATA_DIR=/data` is a valid shape. Do not deploy to a platform with an ephemeral filesystem and expect boards to survive.

This repo ships a `Dockerfile` and `fly.toml` for that setup:

```bash
fly volumes create joylab_data --region cdg --size 1
fly deploy
```

The volume survives redeploys. Post a `POST /api/seed` once to load the example workspace into a fresh database. If you only need a quick look from another device, run `npm run build && npm run start` locally and point a tunnel at port 3100.

GitHub hosts the source. It does not host the database.

## Documents

- [PRODUCT_VISION.md](./PRODUCT_VISION.md) — why this exists and what it refuses to be
- [ARCHITECTURE.md](./ARCHITECTURE.md) — stack, data model, persistence and AI boundaries
- [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md) — what is next, in order
- [CHANGELOG.md](./CHANGELOG.md) — what changed in this version

## A note on honesty

This project deliberately contains no fake analytics, no invented integrations, no empty modules. Planned features (Project Autopsy, Story Studio, Shoot Planner, Gear Vault, automation, marketplace) are documented and labeled — not simulated in the UI.
