import { notFound } from "next/navigation";
import { getBoardBundle } from "@/lib/data";
import { BoardCanvas } from "@/components/board-canvas";

export const dynamic = "force-dynamic";

export default async function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const bundle = await getBoardBundle(id);
  if (!bundle) notFound();
  const { board, project, elements } = bundle;

  return (
    <div className="page page-board">
      <BoardCanvas
        board={{
          id: board.id,
          title: board.title,
          kind: board.kind,
          description: board.description,
        }}
        project={project ? { id: project.id, title: project.title } : null}
        initialElements={elements}
      />
    </div>
  );
}
