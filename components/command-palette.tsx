"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CornerDownLeft, Search } from "lucide-react";
import type { SearchResults } from "@/lib/types";

type Item = { key: string; group: string; label: string; sublabel?: string; href: string };

const QUICK_LINKS: Item[] = [
  { key: "q-home", group: "Go to", label: "Home", href: "/" },
  { key: "q-projects", group: "Go to", label: "Projects", href: "/projects" },
  { key: "q-boards", group: "Go to", label: "Canvas", href: "/boards" },
  { key: "q-ai", group: "Go to", label: "AI Studio", href: "/ai" },
  { key: "q-clients", group: "Go to", label: "Clients", href: "/clients" },
];

const EMPTY: SearchResults = { projects: [], boards: [], tasks: [], clients: [], elements: [] };

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setResults(EMPTY);
      setActive(0);
      const t = setTimeout(() => inputRef.current?.focus(), 30);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length === 0) {
      setResults(EMPTY);
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const data = (await res.json()) as SearchResults;
        setResults(data);
      } catch {
        setResults(EMPTY);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, open]);

  const items: Item[] = useMemo(() => {
    if (query.trim().length === 0) return QUICK_LINKS;
    const list: Item[] = [];
    for (const p of results.projects) {
      list.push({ key: `p-${p.id}`, group: "Projects", label: p.title, sublabel: p.status, href: `/projects/${p.id}` });
    }
    for (const b of results.boards) {
      list.push({
        key: `b-${b.id}`,
        group: "Boards",
        label: b.title,
        sublabel: b.projectTitle ?? "Standalone",
        href: `/boards/${b.id}`,
      });
    }
    for (const t of results.tasks) {
      list.push({
        key: `t-${t.id}`,
        group: "Tasks",
        label: t.title,
        sublabel: t.status,
        href: t.projectId ? `/projects/${t.projectId}#tasks` : "/projects",
      });
    }
    for (const c of results.clients) {
      list.push({
        key: `c-${c.id}`,
        group: "Clients",
        label: c.name,
        sublabel: c.company,
        href: "/clients",
      });
    }
    for (const e of results.elements) {
      list.push({
        key: `e-${e.id}`,
        group: "Board elements",
        label: e.text || `${e.type} element`,
        sublabel: e.boardTitle,
        href: `/boards/${e.boardId}`,
      });
    }
    return list;
  }, [query, results]);

  useEffect(() => {
    setActive(0);
  }, [items.length, query]);

  const go = useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router],
  );

  if (!open) return null;

  const groups = [...new Set(items.map((i) => i.group))];

  return (
    <div
      className="overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="palette" role="dialog" aria-label="Search workspace">
        <div className="flex items-center gap-3 px-4" style={{ borderBottom: "1px solid var(--line)" }}>
          <Search size={15} style={{ color: "var(--faint)" }} />
          <input
            ref={inputRef}
            className="palette-input"
            style={{ border: 0, paddingLeft: 0 }}
            placeholder="Search projects, boards, notes, clients…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((i) => Math.min(i + 1, items.length - 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((i) => Math.max(i - 1, 0));
              } else if (event.key === "Enter") {
                const item = items[active];
                if (item) go(item.href);
              }
            }}
          />
        </div>
        <div className="palette-results">
          {items.length === 0 && !loading && (
            <div className="p-6 text-center text-[13px]" style={{ color: "var(--muted)" }}>
              No matches in your workspace.
            </div>
          )}
          {loading && items.length === 0 && (
            <div className="p-6 text-center text-[13px]" style={{ color: "var(--faint)" }}>
              Searching…
            </div>
          )}
          {groups.map((group) => (
            <div key={group} className="mb-1">
              <div className="kicker px-2.5 py-2">{group}</div>
              {items
                .filter((i) => i.group === group)
                .map((item) => {
                  const index = items.indexOf(item);
                  return (
                    <div
                      key={item.key}
                      className="palette-item"
                      data-active={index === active}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => go(item.href)}
                    >
                      <ArrowRight size={13} style={{ color: "var(--faint)", flex: "none" }} />
                      <span className="truncate">{item.label}</span>
                      {item.sublabel && (
                        <span className="ml-auto text-[11px] shrink-0" style={{ color: "var(--faint)" }}>
                          {item.sublabel}
                        </span>
                      )}
                    </div>
                  );
                })}
            </div>
          ))}
        </div>
        <div
          className="flex items-center justify-between px-4 py-2.5 text-[10.5px]"
          style={{ borderTop: "1px solid var(--line)", color: "var(--faint)" }}
        >
          <span className="inline-flex items-center gap-1.5">
            <CornerDownLeft size={11} /> open
          </span>
          <span>Searches your saved data only</span>
          <span>esc to close</span>
        </div>
      </div>
    </div>
  );
}
