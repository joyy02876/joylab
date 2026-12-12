import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, LayoutGrid, Sparkles } from "lucide-react";
import { getProjectBundle, getProjectConnections, listClients } from "@/lib/data";
import {
  PROJECT_STATUSES,
  boardKindLabel,
  formatDate,
  relativeDate,
  statusLabel,
  typeLabel,
} from "@/lib/constants";
import { ProjectStatusSelect } from "@/components/project-status-select";
import { ProjectDetailsEditor } from "@/components/project-details-editor";
import { DeleteProjectButton } from "@/components/delete-project-button";
import { BoardCreateButton } from "@/components/board-create-button";
import { TaskList } from "@/components/task-list";
import { ConnectionGraph } from "@/components/connection-graph";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const bundle = await getProjectBundle(id);
  if (!bundle) notFound();
  const { project, client, boards, tasks, activities, relatedProjects } = bundle;
  const graph = await getProjectConnections(id);
  const clients = await listClients();
  const openTasks = tasks.filter((t) => t.status !== "done");
  const doneTasks = tasks.filter((t) => t.status === "done");
  const elementCount = boards.reduce((sum, b) => sum + b.elementCount, 0);
  const statusMeta = PROJECT_STATUSES.find((s) => s.value === project.status);

  return (
    <div className="page">
      <div className="flex items-center gap-2 text-[12px] mb-6" style={{ color: "var(--faint)" }}>
        <Link href="/projects" className="inline-flex items-center gap-1.5 hover:text-[var(--text)]">
          <ArrowLeft size={12} /> Projects
        </Link>
        <span>/</span>
        <span className="truncate" style={{ color: "var(--muted)" }}>
          {project.title}
        </span>
      </div>

      {project.status === "completed" && (
        <div
          className="card p-4 mb-6 flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: "color-mix(in srgb, var(--success) 35%, var(--line))" }}
        >
          <div>
            <div className="kicker mb-1" style={{ color: "var(--success)" }}>
              Completed {formatDate(project.completedAt)}
            </div>
            <div className="text-[13px]" style={{ color: "var(--text-soft)" }}>
              The reflection step — Project Autopsy — is the flagship feature and is not built yet. This project is ready for it.
            </div>
          </div>
          <Link href="/settings#roadmap" className="btn btn-sm">
            See roadmap
          </Link>
        </div>
      )}

      <header className="mb-8 rise">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="chip">{typeLabel(project.type)}</span>
          <span className="chip">
            <span className={`status-dot status-${project.status}`} />
            {statusLabel(project.status)}
          </span>
          {client && <span className="chip">Client · {client.name}</span>}
          <span className="chip">{elementCount} elements</span>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div style={{ maxWidth: 760 }}>
            <h1 className="display" style={{ fontSize: 42 }}>
              {project.title}
            </h1>
            {project.description && (
              <p className="body-copy mt-3" style={{ maxWidth: 680 }}>
                {project.description}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ProjectStatusSelect projectId={project.id} status={project.status} />
            <ProjectDetailsEditor project={project} clients={clients} />
            <Link href={`/ai?projectId=${project.id}`} className="btn btn-sm">
              <Sparkles size={12} /> Ask AI
            </Link>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 grid-lines mb-10 rise-2">
        <div className="p-4">
          <div className="stat-number" style={{ fontSize: 28 }}>
            {boards.length}
          </div>
          <div className="kicker mt-1.5">Boards</div>
        </div>
        <div className="p-4">
          <div className="stat-number" style={{ fontSize: 28 }}>
            {openTasks.length}
          </div>
          <div className="kicker mt-1.5">Open tasks</div>
        </div>
        <div className="p-4">
          <div className="stat-number" style={{ fontSize: 28 }}>
            {doneTasks.length}
          </div>
          <div className="kicker mt-1.5">Completed tasks</div>
        </div>
        <div className="p-4">
          <div className="serif text-[19px] leading-tight">
            {project.dueDate ? formatDate(project.dueDate) : "No due date"}
          </div>
          <div className="kicker mt-1.5">Deadline</div>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr] rise-3">
        <div className="flex flex-col gap-10">
          <section>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="section-title">Purpose & brief</h2>
            </div>
            <div className="card card-pad flex flex-col gap-5">
              <div>
                <div className="kicker mb-2">Objective</div>
                <p className="text-[14px] leading-relaxed whitespace-pre-wrap" style={{ color: project.objective ? "var(--text-soft)" : "var(--faint)" }}>
                  {project.objective || "No objective written yet. Edit the details to state what success looks like."}
                </p>
              </div>
              <hr className="hairline" />
              <div>
                <div className="kicker mb-2">Brief</div>
                <p
                  className="text-[13.5px] leading-relaxed whitespace-pre-wrap"
                  style={{ color: project.brief ? "var(--muted)" : "var(--faint)" }}
                >
                  {project.brief || "No brief yet. Keep the original constraints here so they survive the project."}
                </p>
              </div>
            </div>
          </section>

          <section>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="section-title">Boards</h2>
              <BoardCreateButton
                projects={[{ id: project.id, title: project.title }]}
                projectId={project.id}
                label="New board"
                small
              />
            </div>
            {boards.length === 0 ? (
              <div className="empty-state">
                <p className="mb-1 text-[13.5px]">No boards yet.</p>
                <p className="text-[12px]">Start with a moodboard, a storyboard or a plain freeform board.</p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {boards.map((board) => (
                  <Link key={board.id} href={`/boards/${board.id}`} className="card card-hover p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="chip">{boardKindLabel(board.kind === "storyboard" ? "storyboard" : board.kind)}</span>
                      <LayoutGrid size={13} style={{ color: "var(--faint)" }} />
                    </div>
                    <div>
                      <h3 className="serif text-[18px] leading-tight">{board.title}</h3>
                      {board.description && (
                        <p className="text-[11.5px] mt-1 line-clamp-2" style={{ color: "var(--muted)" }}>
                          {board.description}
                        </p>
                      )}
                    </div>
                    <div className="mt-auto flex items-center justify-between text-[10.5px]" style={{ color: "var(--faint)" }}>
                      <span>{board.elementCount} elements</span>
                      <span>updated {relativeDate(board.updatedAt)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section id="tasks">
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="section-title">Tasks</h2>
              <span className="kicker">{openTasks.length} open</span>
            </div>
            <div className="card card-pad">
              <TaskList
                initialTasks={tasks.map((t) => ({
                  id: t.id,
                  title: t.title,
                  status: t.status,
                  priority: t.priority,
                  dueDate: t.dueDate,
                  projectId: t.projectId,
                }))}
                allowAdd
                newTaskProjectId={project.id}
                emptyText="No tasks yet. Add the next concrete step."
              />
            </div>
          </section>

          <section>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="section-title">Connections</h2>
              <span className="kicker">Read from the database</span>
            </div>
            <ConnectionGraph nodes={graph.nodes} edges={graph.edges} />
            {relatedProjects.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {relatedProjects.map((related) => (
                  <Link key={related.id} href={`/projects/${related.id}`} className="chip hover:border-[var(--accent)]">
                    {related.label || "Related"} · {related.title}
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section className="card card-pad">
            <h2 className="section-title mb-4" style={{ fontSize: 17 }}>
              Details
            </h2>
            <dl className="flex flex-col gap-3 text-[12.5px]">
              <div className="flex justify-between gap-4">
                <dt style={{ color: "var(--faint)" }}>Status</dt>
                <dd style={{ color: "var(--text-soft)" }}>{statusMeta?.label ?? project.status}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt style={{ color: "var(--faint)" }}>Client</dt>
                <dd style={{ color: "var(--text-soft)" }}>
                  {client ? <Link href="/clients" className="link-underline">{client.name}</Link> : "Self-initiated"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt style={{ color: "var(--faint)" }}>Discipline</dt>
                <dd style={{ color: "var(--text-soft)" }}>{typeLabel(project.type)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt style={{ color: "var(--faint)" }}>Started</dt>
                <dd style={{ color: "var(--text-soft)" }}>{project.startDate ? formatDate(project.startDate) : "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt style={{ color: "var(--faint)" }}>Due</dt>
                <dd style={{ color: "var(--text-soft)" }}>{project.dueDate ? formatDate(project.dueDate) : "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt style={{ color: "var(--faint)" }}>Last updated</dt>
                <dd style={{ color: "var(--text-soft)" }}>{relativeDate(project.updatedAt)}</dd>
              </div>
            </dl>
            <hr className="hairline my-5" />
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px]" style={{ color: "var(--faint)" }}>
                Created {formatDate(project.createdAt)}
              </span>
              <DeleteProjectButton projectId={project.id} title={project.title} />
            </div>
          </section>

          <section className="card card-pad">
            <h2 className="section-title mb-2" style={{ fontSize: 17 }}>
              Activity
            </h2>
            {activities.length === 0 ? (
              <p className="text-[12.5px]" style={{ color: "var(--faint)" }}>
                No activity recorded yet.
              </p>
            ) : (
              <div>
                {activities.map((activity) => (
                  <div key={activity.id} className="timeline-row">
                    <span className="timeline-mark" />
                    <div className="min-w-0">
                      <div className="text-[12px] leading-snug" style={{ color: "var(--text-soft)" }}>
                        {activity.summary}
                      </div>
                      <div className="text-[10px] mt-0.5" style={{ color: "var(--faint)" }}>
                        {relativeDate(activity.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card card-pad">
            <div className="kicker mb-2">Reflection</div>
            <h2 className="serif text-[19px] leading-tight mb-2">Project Autopsy</h2>
            <p className="text-[12.5px] leading-relaxed mb-4" style={{ color: "var(--muted)" }}>
              A structured review of what worked, what failed and what to change next time. This is the next major build —
              not a placeholder button.
            </p>
            <Link href="/settings#roadmap" className="text-[12px] link-underline inline-flex items-center gap-1" style={{ color: "var(--accent)" }}>
              Roadmap <ArrowUpRight size={11} />
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
