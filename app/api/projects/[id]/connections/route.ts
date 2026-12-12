import { getProjectConnections } from "@/lib/data";
import { notFound, ok } from "@/lib/http";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const graph = await getProjectConnections(id);
  if (graph.nodes.length === 0) return notFound("Project not found");
  return ok(graph);
}
