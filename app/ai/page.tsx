import { AI_MODES, getAiConfig } from "@/lib/ai";
import { listBoards, listProjects } from "@/lib/data";
import { AiStudio } from "@/components/ai-studio";

export const dynamic = "force-dynamic";

export default async function AiPage({
  searchParams,
}: {
  searchParams: Promise<{ projectId?: string; boardId?: string }>;
}) {
  const params = await searchParams;
  const config = await getAiConfig();
  const projects = (await listProjects()).map((p) => ({ id: p.id, title: p.title }));
  const boards = (await listBoards()).map((b) => ({ id: b.id, title: b.title, projectId: b.projectId }));

  return (
    <div className="page">
      <header className="mb-8 rise">
        <div className="kicker mb-3">Intelligence layer</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="display" style={{ fontSize: 42 }}>
              AI Studio
            </h1>
            <p className="body-copy mt-2" style={{ maxWidth: 620 }}>
              A creative partner that reads the work you actually saved. Choose a mode, attach context, and keep the
              conversation attached to the project.
            </p>
          </div>
          <span className="chip" style={config.configured ? { color: "var(--success)", borderColor: "color-mix(in srgb, var(--success) 35%, transparent)" } : undefined}>
            <span className="status-dot" style={{ background: config.configured ? "var(--success)" : "var(--faint)" }} />
            {config.configured ? "Model connected" : "Local mode"}
          </span>
        </div>
      </header>

      <div className="rise-2">
        <AiStudio
          config={config}
          modes={[...AI_MODES]}
          projects={projects}
          boards={boards}
          initialProjectId={params.projectId ?? null}
          initialBoardId={params.boardId ?? null}
        />
      </div>
    </div>
  );
}
