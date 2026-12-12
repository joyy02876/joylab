import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, LayoutGrid, Plus } from "lucide-react";
import { getHomeData } from "@/lib/data";
import { getProfile } from "@/lib/profile";
import { formatDate, isOverdue, relativeDate, statusLabel, typeLabel } from "@/lib/constants";
import { QuickCapture } from "@/components/quick-capture";
import { SeedExampleButton } from "@/components/seed-example-button";
import { TaskList } from "@/components/task-list";

export const dynamic = "force-dynamic";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return "Still up?";
  if (hour < 12) return "Good morning.";
  if (hour < 18) return "Good afternoon.";
  return "Good evening.";
}

export default async function HomePage() {
  const profile = await getProfile();
  if (!profile.onboarded) redirect("/welcome");
  const data = await getHomeData();
  const empty = data.activeProjects.length === 0 && data.recentBoards.length === 0;
  const dateLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="page">
      <header className="rise mb-10">
        <div className="kicker mb-3">{dateLabel}</div>
        <h1 className="display" style={{ fontSize: 48, maxWidth: 720 }}>
          {greeting()}
          {profile.name ? ` ${profile.name}.` : ""}
        </h1>
        <p className="body-copy mt-3" style={{ maxWidth: 580 }}>
          Your projects, their boards and one studio that helps you think. Start something below, or pick up where you
          left off.
        </p>
        <div className="mt-6" style={{ maxWidth: 660 }}>
          <QuickCapture />
        </div>
      </header>

      <div
        className="panel px-4 py-3 mb-8 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[12px] rise-2"
        style={{ color: "var(--muted)" }}
      >
        <span className="kicker" style={{ marginRight: 6 }}>
          How it flows
        </span>
        <Link href="/projects" className="link-underline" style={{ color: "var(--text-soft)" }}>
          1 · Project
        </Link>
        <ArrowRight size={11} style={{ color: "var(--faint)" }} />
        <Link href="/boards" className="link-underline" style={{ color: "var(--text-soft)" }}>
          2 · Board
        </Link>
        <ArrowRight size={11} style={{ color: "var(--faint)" }} />
        <Link href="/ai" className="link-underline" style={{ color: "var(--text-soft)" }}>
          3 · AI Studio
        </Link>
        <span style={{ color: "var(--faint)", marginLeft: 8 }}>
          A project holds the work; its board is where you think; the studio reads only what you attach.
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 grid-lines mb-10 rise-2">
        <div className="p-5">
          <div className="stat-number">{data.stats.active}</div>
          <div className="kicker mt-2">In flight</div>
        </div>
        <div className="p-5">
          <div className="stat-number">{data.stats.openTasks}</div>
          <div className="kicker mt-2">Open tasks</div>
        </div>
        <div className="p-5">
          <div className="stat-number">{data.stats.boards}</div>
          <div className="kicker mt-2">Boards</div>
        </div>
        <div className="p-5">
          <div className="stat-number">{data.stats.elements}</div>
          <div className="kicker mt-2">Elements</div>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr] rise-3">
        <div className="flex flex-col gap-10">
          <section>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="section-title">In flight</h2>
              <Link href="/projects" className="text-[12px] link-underline" style={{ color: "var(--muted)" }}>
                All projects
              </Link>
            </div>

            {empty ? (
              <div className="card card-pad">
                <h3 className="serif text-[22px] mb-2">A clean table</h3>
                <p className="body-copy mb-5" style={{ fontSize: 14 }}>
                  Start with a real project, or load a small example workspace built around photography, film and print.
                  Everything stays local.
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <SeedExampleButton />
                  <Link href="/projects" className="text-[12.5px] link-underline" style={{ color: "var(--muted)" }}>
                    Go to projects
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {data.activeProjects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="card card-hover project-card"
                    style={{ "--card-accent": project.coverColor } as React.CSSProperties}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="chip">{typeLabel(project.type)}</span>
                      <span className="inline-flex items-center gap-1.5 text-[10.5px]" style={{ color: "var(--muted)" }}>
                        <span className={`status-dot status-${project.status}`} />
                        {statusLabel(project.status)}
                      </span>
                    </div>
                    <h3>{project.title}</h3>
                    <p className="text-[12.5px] leading-relaxed line-clamp-2" style={{ color: "var(--muted)" }}>
                      {project.description || "No description yet."}
                    </p>
                    <div className="mt-auto flex items-center justify-between text-[11px]" style={{ color: "var(--faint)" }}>
                      <span>{project.clientName ?? "Self-initiated"}</span>
                      <span>
                        {project.boardCount} board{project.boardCount === 1 ? "" : "s"} · {project.openTaskCount} open
                      </span>
                    </div>
                    {project.dueDate && (
                      <div className="text-[11px]" style={{ color: isOverdue(project.dueDate) ? "var(--danger)" : "var(--faint)" }}>
                        Due {formatDate(project.dueDate)}
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </section>

          {data.recentBoards.length > 0 && (
            <section>
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="section-title">Recent canvas</h2>
                <Link href="/boards" className="text-[12px] link-underline" style={{ color: "var(--muted)" }}>
                  All boards
                </Link>
              </div>
              <div className="card overflow-hidden">
                {data.recentBoards.map((board, index) => (
                  <Link
                    key={board.id}
                    href={`/boards/${board.id}`}
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-[var(--bg-elev)]"
                    style={{ borderTop: index === 0 ? "none" : "1px solid var(--line)" }}
                  >
                    <span className="w-7 h-7 rounded-md flex items-center justify-center flex-none" style={{ background: "var(--bg-elev-2)", color: "var(--accent)" }}>
                      <LayoutGrid size={13} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] truncate">{board.title}</div>
                      <div className="text-[11px] truncate" style={{ color: "var(--faint)" }}>
                        {board.projectTitle ?? "Standalone"} · {board.elementCount} elements · updated {relativeDate(board.updatedAt)}
                      </div>
                    </div>
                    <ArrowRight size={13} style={{ color: "var(--faint)" }} />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {empty && (
            <section>
              <h2 className="section-title mb-4">What JOY LAB does</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  ["Boards", "Freeform space for references, notes and direction."],
                  ["Projects", "Every board, task and person connected to the work."],
                  ["AI Studio", "Model help with real context, or local analysis without a model."],
                  ["Clients", "People, contact details and the projects they touch."],
                ].map(([title, copy]) => (
                  <div key={title} className="panel p-4">
                    <div className="serif text-[16px] mb-1">{title}</div>
                    <p className="text-[12px] leading-relaxed" style={{ color: "var(--muted)" }}>
                      {copy}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <section className="card card-pad">
            <div className="flex items-baseline justify-between mb-2">
              <h2 className="section-title" style={{ fontSize: 17 }}>
                Next up
              </h2>
              <span className="kicker">{data.openTasks.length} open</span>
            </div>
            <TaskList
              initialTasks={data.openTasks.map((t) => ({
                id: t.id,
                title: t.title,
                status: t.status,
                priority: t.priority,
                dueDate: t.dueDate,
                projectId: t.projectId,
                projectTitle: t.projectTitle,
              }))}
              showProject
              emptyText="No open tasks. Add some inside a project."
            />
          </section>

          <section className="card card-pad">
            <h2 className="section-title mb-2" style={{ fontSize: 17 }}>
              Activity
            </h2>
            {data.recentActivity.length === 0 ? (
              <p className="text-[13px] py-2" style={{ color: "var(--faint)" }}>
                Project activity will appear here as you work.
              </p>
            ) : (
              <div>
                {data.recentActivity.map((activity) => (
                  <div key={activity.id} className="timeline-row">
                    <span className="timeline-mark" />
                    <div className="min-w-0">
                      <div className="text-[12.5px] leading-snug" style={{ color: "var(--text-soft)" }}>
                        {activity.summary}
                      </div>
                      <div className="text-[10.5px] mt-0.5" style={{ color: "var(--faint)" }}>
                        {activity.projectId && activity.projectTitle ? (
                          <Link href={`/projects/${activity.projectId}`} className="link-underline">
                            {activity.projectTitle}
                          </Link>
                        ) : (
                          "Workspace"
                        )}
                        {" · "}
                        {relativeDate(activity.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <Link
            href="/ai"
            className="card card-pad card-hover flex items-center justify-between"
            style={{ borderColor: "color-mix(in srgb, var(--accent) 25%, var(--line))" }}
          >
            <div>
              <div className="kicker mb-1">AI Studio</div>
              <div className="serif text-[17px]">Work with what you already have</div>
            </div>
            <Plus size={16} style={{ color: "var(--accent)" }} />
          </Link>
        </div>
      </div>
    </div>
  );
}
