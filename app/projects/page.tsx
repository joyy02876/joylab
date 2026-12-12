import Link from "next/link";
import { Search } from "lucide-react";
import { listClients, listProjects } from "@/lib/data";
import { PROJECT_STATUSES, formatDate, isOverdue, statusLabel, typeLabel } from "@/lib/constants";
import { ProjectCreateButton } from "@/components/project-create-button";
import { SeedExampleButton } from "@/components/seed-example-button";

export const dynamic = "force-dynamic";

const FILTERS = [
  { value: "all", label: "All" },
  ...PROJECT_STATUSES.map((s) => ({ value: s.value, label: s.label })),
];

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const params = await searchParams;
  const status = params.status ?? "all";
  const q = params.q ?? "";
  const projects = await listProjects({ status, q });
  const clients = await listClients();
  const total = (await listProjects()).length;

  const hrefFor = (nextStatus: string) => {
    const search = new URLSearchParams();
    if (nextStatus !== "all") search.set("status", nextStatus);
    if (q) search.set("q", q);
    const suffix = search.toString();
    return suffix ? `/projects?${suffix}` : "/projects";
  };

  return (
    <div className="page">
      <header className="flex flex-wrap items-start justify-between gap-5 mb-8 rise">
        <div>
          <div className="kicker mb-3">Workspace</div>
          <h1 className="display" style={{ fontSize: 42 }}>
            Projects
          </h1>
          <p className="body-copy mt-2">
            {total} project{total === 1 ? "" : "s"} · every board, task and client in one place.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ProjectCreateButton clients={clients} />
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 rise-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((filter) => (
            <Link
              key={filter.value}
              href={hrefFor(filter.value)}
              className="chip"
              style={
                status === filter.value
                  ? { borderColor: "var(--accent)", color: "var(--accent)", background: "var(--accent-soft)" }
                  : undefined
              }
            >
              {filter.label}
            </Link>
          ))}
        </div>
        <form action="/projects" className="flex items-center gap-2">
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: "var(--faint)" }} />
            <input
              name="q"
              defaultValue={q}
              className="input"
              style={{ height: 31, width: 210, paddingLeft: 28, fontSize: 12.5 }}
              placeholder="Filter projects…"
            />
          </div>
        </form>
      </div>

      {projects.length === 0 ? (
        <div className="empty-state rise-3">
          {total === 0 ? (
            <>
              <p className="serif text-[20px] mb-2" style={{ color: "var(--text)" }}>
                Nothing here yet
              </p>
              <p className="mb-5" style={{ color: "var(--muted)" }}>
                Create your first project, or load the example workspace to see how the pieces connect.
              </p>
              <div className="flex items-center justify-center gap-3">
                <SeedExampleButton />
                <ProjectCreateButton clients={clients} label="New project" variant="default" />
              </div>
            </>
          ) : (
            <>
              <p className="serif text-[20px] mb-2" style={{ color: "var(--text)" }}>
                No projects match this view
              </p>
              <Link href="/projects" className="link-underline text-[13px]">
                Clear filters
              </Link>
            </>
          )}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 rise-3">
          {projects.map((project) => (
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
    </div>
  );
}
