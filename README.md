# JOY LAB

An AI-powered creative operating system. Local-first, single-user, built to be lived in before it is sold.

JOY LAB is a workspace for photographers, filmmakers, designers, writers and independent studios: freeform canvas, projects that hold everything together, an honest intelligence layer, and — next — a project reflection system (Project Autopsy) that turns finished work into better future work.

This repository is **v0.1.0**: the foundation and the four core experiences are working. Everything in the sidebar works. Nothing is a mockup.

## What works today

- **Home** — real command center: in-flight projects, recent boards, open tasks, activity from the database, quick capture.
- **Projects** — create, filter, edit details, statuses, deadlines, client links, boards, tasks, timeline, relationship map.
- **Canvas** — infinite pan/zoom board; notes, headings, images (local upload), links, checklists, palettes, dividers; drag, resize, inline edit, duplicate, delete, undo/redo, autosave.
- **AI Studio** — five assistant modes with project/board context; conversations persist. Click Connect Gemini once for free, model-backed chat; without a key, deterministic local board analysis still works.
- **Clients** — lightweight CRM records linked to projects.
- **Search** — ⌘K across projects, boards, tasks, clients and board element text.
- **Welcome & profile** — three-step orientation on first run (with an optional example workspace), a local profile with avatar and role, and a clear Project → Board → AI Studio flow.
- **Settings** — workspace name, theme, AI connection (test-before-save), data paths, JSON export, backup instructions, honest roadmap.
- **Local data** — SQLite + files on disk. No account, no cloud dependency.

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
# AI_MODEL=gemini-2.5-flash   # optional
```

Any OpenAI-compatible endpoint still works:

```bash
AI_API_KEY=...
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

Models are never called automatically, and image files are not sent — only board text and captions. Local board analysis works with no key at all.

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
