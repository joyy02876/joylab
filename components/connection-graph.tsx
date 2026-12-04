"use client";

import Link from "next/link";
import type { ConnectionEdge, ConnectionNode } from "@/lib/types";

const W = 800;
const H = 460;

export function ConnectionGraph({ nodes, edges }: { nodes: ConnectionNode[]; edges: ConnectionEdge[] }) {
  const project = nodes.find((n) => n.kind === "project");
  if (!project) return null;
  const clients = nodes.filter((n) => n.kind === "client");
  const boards = nodes.filter((n) => n.kind === "board");
  const allTasks = nodes.filter((n) => n.kind === "task");
  const tasks = allTasks.slice(0, 6);

  const positions = new Map<string, { x: number; y: number }>();
  positions.set(project.id, { x: 400, y: 235 });

  clients.forEach((node, i) => {
    positions.set(node.id, { x: 400, y: 48 + i * 0 });
  });

  const boardStart = 90;
  const boardEnd = 400;
  boards.forEach((node, i) => {
    const y = boards.length === 1 ? 235 : boardStart + (i * (boardEnd - boardStart)) / Math.max(boards.length - 1, 1);
    positions.set(node.id, { x: 678, y });
  });

  const taskStart = 90;
  const taskEnd = 400;
  tasks.forEach((node, i) => {
    const y = tasks.length === 1 ? 235 : taskStart + (i * (taskEnd - taskStart)) / Math.max(tasks.length - 1, 1);
    positions.set(node.id, { x: 122, y });
  });

  const shown = [project, ...clients, ...boards, ...tasks];
  const shownIds = new Set(shown.map((n) => n.id));
  const lines = edges.filter((e) => shownIds.has(e.from) && shownIds.has(e.to));

  return (
    <div>
      <div
        className="relative w-full"
        style={{
          aspectRatio: `${W} / ${H}`,
          minHeight: 320,
          borderRadius: 12,
          border: "1px solid var(--line)",
          background:
            "radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--bg-elev) 55%, transparent), transparent 65%)",
          overflow: "hidden",
        }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full" aria-hidden="true">
          {lines.map((edge) => {
            const from = positions.get(edge.from);
            const to = positions.get(edge.to);
            if (!from || !to) return null;
            const midX = (from.x + to.x) / 2;
            return (
              <path
                key={edge.id}
                d={`M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`}
                fill="none"
                stroke="var(--line-strong)"
                strokeWidth={1}
              />
            );
          })}
        </svg>

        {clients.length > 0 && (
          <span className="kicker absolute" style={{ left: "50%", top: 10, transform: "translateX(-50%)" }}>
            Client
          </span>
        )}
        {boards.length > 0 && (
          <span className="kicker absolute" style={{ right: 14, top: 12 }}>
            Boards
          </span>
        )}
        {tasks.length > 0 && (
          <span className="kicker absolute" style={{ left: 14, top: 12 }}>
            Tasks
          </span>
        )}

        {shown.map((node) => {
          const pos = positions.get(node.id);
          if (!pos) return null;
          const style: React.CSSProperties = {
            left: `${(pos.x / W) * 100}%`,
            top: `${(pos.y / H) * 100}%`,
          };
          const content = (
            <>
              <span className="block truncate" style={{ maxWidth: 150 }}>
                {node.label}
              </span>
              {node.sublabel && (
                <span className="block truncate" style={{ color: "var(--faint)", fontSize: 9.5, marginTop: 2 }}>
                  {node.sublabel}
                </span>
              )}
            </>
          );
          if (node.href) {
            return (
              <Link key={node.id} href={node.href} className="graph-node hover:border-[var(--accent)]" style={style} data-kind={node.kind}>
                {content}
              </Link>
            );
          }
          if (node.kind === "client") {
            return (
              <Link key={node.id} href="/clients" className="graph-node" style={style} data-kind={node.kind}>
                {content}
              </Link>
            );
          }
          return (
            <div key={node.id} className="graph-node" style={style} data-kind={node.kind}>
              {content}
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between mt-2 text-[11px]" style={{ color: "var(--faint)" }}>
        <span>
          {allTasks.length > tasks.length
            ? `Showing ${tasks.length} of ${allTasks.length} tasks. `
            : ""}
          {boards.length} board{boards.length === 1 ? "" : "s"} · {allTasks.length} linked task
          {allTasks.length === 1 ? "" : "s"}
        </span>
        <span>Relationships read from the database</span>
      </div>
    </div>
  );
}
