import Link from "next/link";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { listBoards, listProjects } from "@/lib/data";
import { boardKindLabel, relativeDate } from "@/lib/constants";
import { BoardCreateButton } from "@/components/board-create-button";
import { SeedExampleButton } from "@/components/seed-example-button";

export const dynamic = "force-dynamic";

export default async function BoardsPage({ searchParams }: { searchParams: Promise<{ projectId?: string }> }) {
  const { projectId } = await searchParams;
  const boards = await listBoards();
  const projects = await listProjects();
  const filtered = projectId ? boards.filter((b) => b.projectId === projectId) : boards;
  const activeProject = projectId ? projects.find((p) => p.id === projectId) : null;

  return (
    <div className="page">
      <header className="flex flex-wrap items-start justify-between gap-5 mb-8 rise">
        <div>
          <div className="kicker mb-3">Visual thinking</div>
          <h1 className="display" style={{ fontSize: 42 }}>
            Boards
          </h1>
          <p className="body-copy mt-2">
            {boards.length} board{boards.length === 1 ? "" : "s"} · freeform space for references, direction and story.
          </p>
        </div>
        <BoardCreateButton
          projects={projects.map((p) => ({ id: p.id, title: p.title }))}
          projectId={activeProject?.id ?? null}
        />
      </header>

      <div className="flex flex-wrap gap-1.5 mb-6 rise-2">
        <Link
          href="/boards"
          className="chip"
          style={!activeProject ? { borderColor: "var(--accent)", color: "var(--accent)", background: "var(--accent-soft)" } : undefined}
        >
          All boards
        </Link>
        {projects
          .filter((p) => boards.some((b) => b.projectId === p.id))
          .map((project) => (
            <Link
              key={project.id}
              href={`/boards?projectId=${project.id}`}
              className="chip"
              style={
                activeProject?.id === project.id
                  ? { borderColor: "var(--accent)", color: "var(--accent)", background: "var(--accent-soft)" }
                  : undefined
              }
            >
              {project.title}
            </Link>
          ))}
        {!activeProject && boards.some((b) => !b.projectId) && <span className="chip">Standalone</span>}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state rise-3">
          {boards.length === 0 ? (
            <>
              <p className="serif text-[20px] mb-2" style={{ color: "var(--text)" }}>
                No boards yet
              </p>
              <p className="mb-5" style={{ color: "var(--muted)" }}>
                A board is where an idea becomes visible. Create one, or load the example workspace.
              </p>
              <div className="flex items-center justify-center gap-3">
                <BoardCreateButton projects={projects.map((p) => ({ id: p.id, title: p.title }))} />
                <SeedExampleButton />
              </div>
            </>
          ) : (
            <>
              <p className="serif text-[20px] mb-2" style={{ color: "var(--text)" }}>
                This project has no boards yet
              </p>
              <BoardCreateButton projects={projects.map((p) => ({ id: p.id, title: p.title }))} projectId={projectId ?? null} label="Create the first board" small />
            </>
          )}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 rise-3">
          {filtered.map((board) => (
            <Link key={board.id} href={`/boards/${board.id}`} className="card card-hover p-5 flex flex-col gap-4 min-h-[170px]">
              <div className="flex items-center justify-between gap-2">
                <span className="chip">{boardKindLabel(board.kind)}</span>
                <LayoutGrid size={14} style={{ color: "var(--faint)" }} />
              </div>
              <div>
                <h3 className="serif text-[21px] leading-tight">{board.title}</h3>
                {board.description && (
                  <p className="text-[12px] mt-1.5 line-clamp-2 leading-relaxed" style={{ color: "var(--muted)" }}>
                    {board.description}
                  </p>
                )}
              </div>
              <div className="mt-auto flex items-center justify-between text-[11px]" style={{ color: "var(--faint)" }}>
                <span className="truncate">
                  {board.projectId && board.projectTitle ? board.projectTitle : "Standalone"} · {board.elementCount} elements
                </span>
                <span className="inline-flex items-center gap-1 shrink-0">
                  {relativeDate(board.updatedAt)} <ArrowRight size={11} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
