import Link from "next/link";
import { Database, Download, HardDrive, ShieldCheck } from "lucide-react";
import { DATA_DIR, DB_PATH } from "@/db/client";
import { getAiConfig } from "@/lib/ai";
import { getSetting, getWorkspaceStats } from "@/lib/data";
import { WorkspaceNameForm } from "@/components/workspace-name-form";
import { ThemeSetting } from "@/components/theme-setting";
import { SeedExampleButton } from "@/components/seed-example-button";

export const dynamic = "force-dynamic";

const ROADMAP = [
  {
    title: "Home, Projects, Canvas, AI Studio",
    status: "Shipped",
    note: "Working screens with real persistence, autosave and contextual AI.",
  },
  {
    title: "Client relationships",
    status: "Shipped",
    note: "Clients, contact details and project links. Proposals and invoices are later.",
  },
  {
    title: "Project Autopsy",
    status: "Next",
    note: "The flagship. Structured post-project review, scorecard and improvement plan.",
  },
  {
    title: "Creative timeline",
    status: "Next",
    note: "A chronological view across projects, boards, tasks and lessons.",
  },
  {
    title: "Workspace knowledge graph",
    status: "Next",
    note: "Project-to-project connections exist today. A whole-workspace visual graph is next.",
  },
  {
    title: "Proactive suggestions",
    status: "Later",
    note: "Opt-in observations such as unfinished projects sharing references. Configurable and quiet.",
  },
  {
    title: "Template marketplace",
    status: "Later",
    note: "Shareable board templates, storyboard layouts and production systems.",
  },
  {
    title: "Personal creative intelligence",
    status: "Later",
    note: "Patterns across projects: what works, what delays you, what repeatedly lands.",
  },
];

const PLANNED_MODULES = [
  "Story Studio & storyboards",
  "Shoot Planner",
  "Content Studio",
  "Gear Vault",
  "Post Production",
  "Inspiration Library",
  "Location Scout",
  "Creative Journal",
  "Finance & Budget",
  "Automation engine",
];

export default function SettingsPage() {
  const workspaceName = getSetting("workspaceName", "JOY LAB Studio");
  const stats = getWorkspaceStats();
  const config = getAiConfig();

  return (
    <div className="page" style={{ maxWidth: 900 }}>
      <header className="mb-9 rise">
        <div className="kicker mb-3">Configuration</div>
        <h1 className="display" style={{ fontSize: 42 }}>
          Settings
        </h1>
        <p className="body-copy mt-2">Own the workspace, know where the data lives, and decide what intelligence is allowed.</p>
      </header>

      <div className="flex flex-col gap-6 rise-2">
        <section className="card card-pad">
          <h2 className="section-title mb-4">Workspace</h2>
          <WorkspaceNameForm current={workspaceName} />
          <hr className="hairline my-5" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              [stats.projects, "Projects"],
              [stats.boards, "Boards"],
              [stats.elements, "Elements"],
              [stats.tasks, "Tasks"],
              [stats.clients, "Clients"],
              [stats.activities, "Activities"],
              [stats.connections, "Connections"],
              [6, "Modules shipped"],
            ].map(([value, label]) => (
              <div key={String(label)}>
                <div className="stat-number" style={{ fontSize: 25 }}>
                  {value}
                </div>
                <div className="kicker mt-1">{label}</div>
              </div>
            ))}
          </div>
          {stats.projects === 0 && (
            <>
              <hr className="hairline my-5" />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[12.5px]" style={{ color: "var(--muted)" }}>
                  This workspace is empty. You can load a small example built around photography, film and print.
                </p>
                <SeedExampleButton />
              </div>
            </>
          )}
        </section>

        <section className="card card-pad">
          <h2 className="section-title mb-1">Appearance</h2>
          <p className="text-[12.5px] mb-4" style={{ color: "var(--muted)" }}>
            Dark is the default. The choice is stored in this browser only.
          </p>
          <ThemeSetting />
        </section>

        <section className="card card-pad" id="ai">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div>
              <h2 className="section-title mb-1">AI provider</h2>
              <p className="text-[12.5px]" style={{ color: "var(--muted)" }}>
                Optional. The app is fully usable with no model connected.
              </p>
            </div>
            <span
              className="chip"
              style={
                config.configured
                  ? { color: "var(--success)", borderColor: "color-mix(in srgb, var(--success) 35%, transparent)" }
                  : undefined
              }
            >
              {config.configured ? "Connected" : "Not connected"}
            </span>
          </div>

          <div className="panel p-4 text-[12.5px] flex flex-col gap-2">
            <div className="flex justify-between gap-4">
              <span style={{ color: "var(--faint)" }}>Model</span>
              <span style={{ color: "var(--text-soft)" }}>{config.configured ? config.model : "—"}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span style={{ color: "var(--faint)" }}>Endpoint</span>
              <span className="truncate" style={{ color: "var(--text-soft)", maxWidth: 420 }}>
                {config.configured ? config.baseUrl : "—"}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span style={{ color: "var(--faint)" }}>Key location</span>
              <span style={{ color: "var(--text-soft)" }}>Server environment only</span>
            </div>
          </div>

          <div className="mt-4 text-[12.5px] leading-relaxed" style={{ color: "var(--muted)" }}>
            <p className="mb-2">
              Keys are read from <code style={{ color: "var(--text-soft)" }}>.env.local</code> on the server and are never sent
              to the browser. Any OpenAI-compatible endpoint works.
            </p>
            <pre
              className="p-3 rounded-md text-[11px] overflow-x-auto"
              style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--text-soft)" }}
            >{`AI_API_KEY=...
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini`}</pre>
            <p className="mt-3 flex items-start gap-2">
              <ShieldCheck size={13} style={{ color: "var(--success)", marginTop: 2, flex: "none" }} />
              Nothing is sent automatically. When you press send, text context for the attached project or board is included.
              Image files are not uploaded to the model; only captions and board text are shared. Local analysis never leaves
              the machine.
            </p>
          </div>
        </section>

        <section className="card card-pad" id="data">
          <h2 className="section-title mb-1">Data & backup</h2>
          <p className="text-[12.5px] mb-4" style={{ color: "var(--muted)" }}>
            Everything lives in a local SQLite database plus an uploads folder. No account, no subscription.
          </p>
          <div className="panel p-4 flex flex-col gap-2.5 text-[12px]">
            <div className="flex items-center gap-2.5">
              <Database size={13} style={{ color: "var(--faint)" }} />
              <span style={{ color: "var(--faint)", width: 70 }}>Database</span>
              <code className="truncate" style={{ color: "var(--text-soft)" }}>
                {DB_PATH}
              </code>
            </div>
            <div className="flex items-center gap-2.5">
              <HardDrive size={13} style={{ color: "var(--faint)" }} />
              <span style={{ color: "var(--faint)", width: 70 }}>Media</span>
              <code className="truncate" style={{ color: "var(--text-soft)" }}>
                {DATA_DIR}/uploads
              </code>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-4">
            <a className="btn btn-sm" href="/api/export">
              <Download size={12} /> Export everything as JSON
            </a>
            <Link href="/ai" className="btn btn-sm">
              AI Studio
            </Link>
          </div>
          <div className="mt-4">
            <div className="kicker mb-2">Backing up to an external drive</div>
            <pre
              className="p-3 rounded-md text-[11px] overflow-x-auto"
              style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--text-soft)" }}
            >{`# stop the app, then copy the whole data folder
rsync -av "${DATA_DIR}/" /Volumes/YourSSD/joylab-backup/
# restore is the reverse; keep the app stopped while copying`}</pre>
          </div>
        </section>

        <section className="card card-pad" id="roadmap">
          <h2 className="section-title mb-1">Roadmap</h2>
          <p className="text-[12.5px] mb-5" style={{ color: "var(--muted)" }}>
            What is built is built. What is not is labeled honestly.
          </p>
          <div className="flex flex-col">
            {ROADMAP.map((item, index) => (
              <div
                key={item.title}
                className="flex items-start gap-4 py-3.5"
                style={{ borderTop: index === 0 ? "none" : "1px solid var(--line)" }}
              >
                <span
                  className="chip shrink-0"
                  style={
                    item.status === "Shipped"
                      ? { color: "var(--success)", borderColor: "color-mix(in srgb, var(--success) 35%, transparent)" }
                      : item.status === "Next"
                        ? { color: "var(--accent)", borderColor: "color-mix(in srgb, var(--accent) 35%, transparent)", background: "var(--accent-soft)" }
                        : undefined
                  }
                >
                  {item.status}
                </span>
                <div>
                  <div className="text-[13.5px]" style={{ color: "var(--text-soft)" }}>
                    {item.title}
                  </div>
                  <div className="text-[11.5px] mt-0.5 leading-relaxed" style={{ color: "var(--faint)" }}>
                    {item.note}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <hr className="hairline my-5" />
          <div className="kicker mb-2">Planned modules (not in the sidebar until they work)</div>
          <div className="flex flex-wrap gap-1.5">
            {PLANNED_MODULES.map((module) => (
              <span key={module} className="chip" style={{ textTransform: "none", letterSpacing: 0 }}>
                {module}
              </span>
            ))}
          </div>
        </section>

        <section className="card card-pad">
          <h2 className="section-title mb-1">Product documents</h2>
          <p className="text-[12.5px]" style={{ color: "var(--muted)" }}>
            The repository keeps its direction in <code>PRODUCT_VISION.md</code>, <code>ARCHITECTURE.md</code>,{" "}
            <code>DEVELOPMENT_ROADMAP.md</code> and <code>CHANGELOG.md</code>.
          </p>
        </section>
      </div>
    </div>
  );
}
