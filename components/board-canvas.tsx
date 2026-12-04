"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  GripHorizontal,
  Image as ImageIcon,
  Link2,
  ListChecks,
  Loader2,
  Maximize2,
  Minus,
  Palette as PaletteIcon,
  Plus,
  Redo2,
  Sparkles,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { boardKindLabel } from "@/lib/constants";
import type { BoardElementDTO, ElementContent, ElementType } from "@/lib/types";

type Viewport = { x: number; y: number; zoom: number };
type Drag =
  | { kind: "pan"; startX: number; startY: number; originX: number; originY: number }
  | { kind: "move"; id: string; startX: number; startY: number; originX: number; originY: number; zoom: number }
  | {
      kind: "resize";
      id: string;
      startX: number;
      startY: number;
      originW: number;
      originH: number;
      zoom: number;
    };

type SaveState = "saved" | "dirty" | "saving" | "error";

const MIN_ZOOM = 0.18;
const MAX_ZOOM = 2.4;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function safeUrl(url: string | undefined): string {
  if (!url) return "#";
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed.toString();
  } catch {
    // ignore invalid URLs
  }
  return "#";
}

function isInteractive(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && !!target.closest("input, textarea, select, button, a, [data-no-drag]");
}

function defaultContent(type: ElementType): ElementContent {
  switch (type) {
    case "note":
      return { text: "" };
    case "heading":
      return { text: "New heading" };
    case "link":
      return { url: "", title: "", description: "" };
    case "checklist":
      return { title: "Checklist", items: [{ id: crypto.randomUUID(), text: "", done: false }] };
    case "palette":
      return { title: "Palette", colors: ["#D9A15F", "#8C6A4F", "#3E4A46", "#EDE3D2"] };
    case "divider":
      return { label: "" };
    default:
      return {};
  }
}

function defaultSize(type: ElementType): { width: number; height: number } {
  switch (type) {
    case "heading":
      return { width: 380, height: 54 };
    case "link":
      return { width: 300, height: 132 };
    case "checklist":
      return { width: 280, height: 210 };
    case "palette":
      return { width: 280, height: 160 };
    case "divider":
      return { width: 340, height: 48 };
    case "image":
      return { width: 280, height: 350 };
    default:
      return { width: 270, height: 160 };
  }
}

export function BoardCanvas({
  board,
  project,
  initialElements,
}: {
  board: { id: string; title: string; kind: string; description: string };
  project: { id: string; title: string } | null;
  initialElements: BoardElementDTO[];
}) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [elements, setElements] = useState<BoardElementDTO[]>(initialElements);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<Viewport>({ x: 60, y: 60, zoom: 0.9 });
  const [drag, setDrag] = useState<Drag | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [title, setTitle] = useState(board.title);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [historyLen, setHistoryLen] = useState(1);

  const versionRef = useRef(0);
  const firstSave = useRef(true);
  const applyingHistory = useRef(false);
  const historyRef = useRef<{ stack: BoardElementDTO[][]; index: number }>({
    stack: [structuredClone(initialElements)],
    index: 0,
  });

  const selected = elements.find((el) => el.id === selectedId) ?? null;

  /* ---------- initial fit ---------- */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const raf = requestAnimationFrame(() => {
      const rect = root.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      if (initialElements.length === 0) {
        setViewport({ x: rect.width / 2 - 200, y: rect.height / 2 - 150, zoom: 1 });
        return;
      }
      const minX = Math.min(...initialElements.map((e) => e.x));
      const minY = Math.min(...initialElements.map((e) => e.y));
      const maxX = Math.max(...initialElements.map((e) => e.x + e.width));
      const maxY = Math.max(...initialElements.map((e) => e.y + e.height));
      const zoom = clamp(
        Math.min((rect.width - 140) / (maxX - minX), (rect.height - 140) / (maxY - minY)),
        MIN_ZOOM,
        1.05,
      );
      setViewport({
        x: (rect.width - (maxX - minX) * zoom) / 2 - minX * zoom,
        y: (rect.height - (maxY - minY) * zoom) / 2 - minY * zoom,
        zoom,
      });
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- autosave ---------- */
  useEffect(() => {
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    const version = ++versionRef.current;
    setSaveState("dirty");
    const timer = setTimeout(async () => {
      setSaveState("saving");
      try {
        const res = await fetch(`/api/boards/${board.id}/elements`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ elements }),
        });
        if (!res.ok) throw new Error();
        setSaveState(versionRef.current === version ? "saved" : "dirty");
      } catch {
        setSaveState("error");
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [elements, board.id]);

  async function saveNow() {
    setSaveState("saving");
    const version = versionRef.current;
    try {
      const res = await fetch(`/api/boards/${board.id}/elements`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ elements }),
      });
      if (!res.ok) throw new Error();
      setSaveState(versionRef.current === version ? "saved" : "dirty");
    } catch {
      setSaveState("error");
    }
  }

  /* ---------- grouped history ---------- */
  useEffect(() => {
    if (applyingHistory.current) {
      applyingHistory.current = false;
      return;
    }
    const timer = setTimeout(() => {
      const current = historyRef.current.stack[historyRef.current.index];
      if (JSON.stringify(current) === JSON.stringify(elements)) return;
      const stack = historyRef.current.stack.slice(0, historyRef.current.index + 1);
      stack.push(structuredClone(elements));
      historyRef.current = { stack, index: stack.length - 1 };
      setHistoryLen(stack.length);
    }, 650);
    return () => clearTimeout(timer);
  }, [elements]);

  const undo = useCallback(() => {
    const h = historyRef.current;
    if (h.index === 0) return;
    applyingHistory.current = true;
    h.index -= 1;
    setElements(structuredClone(h.stack[h.index]));
    setSelectedId(null);
    setHistoryLen(h.stack.length);
  }, []);

  const redo = useCallback(() => {
    const h = historyRef.current;
    if (h.index >= h.stack.length - 1) return;
    applyingHistory.current = true;
    h.index += 1;
    setElements(structuredClone(h.stack[h.index]));
    setSelectedId(null);
    setHistoryLen(h.stack.length);
  }, []);

  const patchElement = useCallback((id: string, patch: Partial<BoardElementDTO>) => {
    setElements((list) => list.map((el) => (el.id === id ? { ...el, ...patch } : el)));
  }, []);

  const patchContent = useCallback((id: string, patch: Partial<ElementContent>) => {
    setElements((list) =>
      list.map((el) => (el.id === id ? { ...el, content: { ...el.content, ...patch } } : el)),
    );
  }, []);

  const selectElement = useCallback((id: string) => {
    setSelectedId(id);
    setElements((list) => {
      const maxZ = Math.max(0, ...list.map((el) => el.zIndex));
      const target = list.find((el) => el.id === id);
      if (!target || target.zIndex === maxZ) return list;
      return list.map((el) => (el.id === id ? { ...el, zIndex: maxZ + 1 } : el));
    });
  }, []);

  const removeElement = useCallback(
    (id: string) => {
      setElements((list) => list.filter((el) => el.id !== id));
      setSelectedId((current) => (current === id ? null : current));
    },
    [],
  );

  const duplicateSelected = useCallback(() => {
    if (!selected) return;
    const maxZ = Math.max(0, ...elements.map((el) => el.zIndex));
    const copy: BoardElementDTO = {
      ...structuredClone(selected),
      id: crypto.randomUUID(),
      x: selected.x + 28,
      y: selected.y + 28,
      zIndex: maxZ + 1,
    };
    setElements((list) => [...list, copy]);
    setSelectedId(copy.id);
  }, [selected, elements]);

  /* ---------- keyboard ---------- */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const editing =
        event.target instanceof HTMLElement &&
        (event.target.tagName === "INPUT" ||
          event.target.tagName === "TEXTAREA" ||
          event.target.tagName === "SELECT" ||
          event.target.isContentEditable);
      if (editing) return;

      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && event.key.toLowerCase() === "d") {
        event.preventDefault();
        duplicateSelected();
        return;
      }
      if (event.key === "Escape") {
        setSelectedId(null);
        return;
      }
      if (!selected) return;
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        removeElement(selected.id);
        return;
      }
      const step = event.shiftKey ? 10 : 1;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        patchElement(selected.id, { x: selected.x - step });
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        patchElement(selected.id, { x: selected.x + step });
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        patchElement(selected.id, { y: selected.y - step });
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        patchElement(selected.id, { y: selected.y + step });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, undo, redo, duplicateSelected, removeElement, patchElement]);

  /* ---------- wheel zoom / pan ---------- */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = root.getBoundingClientRect();
      const cx = event.clientX - rect.left;
      const cy = event.clientY - rect.top;
      if (event.ctrlKey || event.metaKey) {
        setViewport((vp) => {
          const wx = (cx - vp.x) / vp.zoom;
          const wy = (cy - vp.y) / vp.zoom;
          const zoom = clamp(vp.zoom * Math.exp(-event.deltaY * 0.0022), MIN_ZOOM, MAX_ZOOM);
          return { zoom, x: cx - wx * zoom, y: cy - wy * zoom };
        });
      } else {
        setViewport((vp) => ({ ...vp, x: vp.x - event.deltaX, y: vp.y - event.deltaY }));
      }
    };
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => root.removeEventListener("wheel", onWheel);
  }, []);

  /* ---------- drag loop ---------- */
  useEffect(() => {
    if (!drag) return;
    const onMove = (event: PointerEvent) => {
      if (drag.kind === "pan") {
        setViewport((vp) => ({
          ...vp,
          x: drag.originX + (event.clientX - drag.startX),
          y: drag.originY + (event.clientY - drag.startY),
        }));
      } else if (drag.kind === "move") {
        const dx = (event.clientX - drag.startX) / drag.zoom;
        const dy = (event.clientY - drag.startY) / drag.zoom;
        patchElement(drag.id, { x: Math.round(drag.originX + dx), y: Math.round(drag.originY + dy) });
      } else {
        const dx = (event.clientX - drag.startX) / drag.zoom;
        const dy = (event.clientY - drag.startY) / drag.zoom;
        patchElement(drag.id, {
          width: Math.round(clamp(drag.originW + dx, 90, 4000)),
          height: Math.round(clamp(drag.originH + dy, 44, 4000)),
        });
      }
    };
    const onUp = () => setDrag(null);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [drag, patchElement]);

  function startMove(el: BoardElementDTO, event: React.PointerEvent) {
    if (event.button !== 0) return;
    selectElement(el.id);
    setDrag({
      kind: "move",
      id: el.id,
      startX: event.clientX,
      startY: event.clientY,
      originX: el.x,
      originY: el.y,
      zoom: viewport.zoom,
    });
  }

  function addElement(type: ElementType, content?: ElementContent, size?: { width: number; height: number }) {
    const root = rootRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    const dims = size ?? defaultSize(type);
    const x = Math.round((rect.width / 2 - viewport.x) / viewport.zoom - dims.width / 2);
    const y = Math.round((rect.height / 2 - viewport.y) / viewport.zoom - dims.height / 2);
    const maxZ = Math.max(0, ...elements.map((el) => el.zIndex));
    const el: BoardElementDTO = {
      id: crypto.randomUUID(),
      boardId: board.id,
      type,
      x: x + Math.round((Math.random() - 0.5) * 30),
      y: y + Math.round((Math.random() - 0.5) * 30),
      width: dims.width,
      height: dims.height,
      rotation: 0,
      zIndex: maxZ + 1,
      content: content ?? defaultContent(type),
    };
    setElements((list) => [...list, el]);
    setSelectedId(el.id);
    setFocusId(el.id);
  }

  async function uploadImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    setNotice("");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      const url: string = data.url;
      const img = new Image();
      img.src = url;
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });
      const width = 280;
      const ratio = img.naturalWidth > 0 ? img.naturalHeight / img.naturalWidth : 1.2;
      const height = Math.round(clamp(width * ratio + 36, 180, 520));
      addElement("image", { src: url, caption: "" }, { width, height });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function fitView() {
    const root = rootRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    if (elements.length === 0) {
      setViewport({ x: rect.width / 2 - 200, y: rect.height / 2 - 150, zoom: 1 });
      return;
    }
    const minX = Math.min(...elements.map((e) => e.x));
    const minY = Math.min(...elements.map((e) => e.y));
    const maxX = Math.max(...elements.map((e) => e.x + e.width));
    const maxY = Math.max(...elements.map((e) => e.y + e.height));
    const zoom = clamp(Math.min((rect.width - 120) / (maxX - minX), (rect.height - 120) / (maxY - minY)), MIN_ZOOM, 1.2);
    setViewport({
      x: (rect.width - (maxX - minX) * zoom) / 2 - minX * zoom,
      y: (rect.height - (maxY - minY) * zoom) / 2 - minY * zoom,
      zoom,
    });
  }

  function zoomBy(factor: number) {
    const root = rootRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    setViewport((vp) => {
      const wx = (cx - vp.x) / vp.zoom;
      const wy = (cy - vp.y) / vp.zoom;
      const zoom = clamp(vp.zoom * factor, MIN_ZOOM, MAX_ZOOM);
      return { zoom, x: cx - wx * zoom, y: cy - wy * zoom };
    });
  }

  async function renameBoard() {
    const next = title.trim();
    if (!next || next === board.title) {
      setTitle(board.title);
      return;
    }
    try {
      const res = await fetch(`/api/boards/${board.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: next }),
      });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      setTitle(board.title);
      setNotice("Could not rename the board");
    }
  }

  return (
    <>
      <div className="canvas-topbar">
        <div className="flex items-center gap-3 min-w-0">
          <Link href={project ? `/projects/${project.id}` : "/boards"} className="icon-btn" aria-label="Back">
            <ArrowLeft size={16} />
          </Link>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={renameBoard}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            className="serif"
            style={{
              fontSize: 16,
              background: "transparent",
              border: "1px solid transparent",
              borderRadius: 6,
              padding: "3px 6px",
              outline: "none",
              minWidth: 120,
              maxWidth: 380,
              color: "var(--text)",
            }}
            aria-label="Board title"
          />
          <span className="chip">{boardKindLabel(board.kind)}</span>
          {project && (
            <Link href={`/projects/${project.id}`} className="chip hidden md:inline-flex hover:border-[var(--accent)]">
              {project.title}
            </Link>
          )}
        </div>
        <div className="flex items-center gap-3">
          {notice && (
            <span className="text-[11.5px]" style={{ color: "var(--danger)" }}>
              {notice}
            </span>
          )}
          <span className="text-[11px] hidden sm:inline-flex items-center gap-1.5" style={{ color: "var(--faint)" }}>
            <span
              className="status-dot"
              style={{
                background:
                  saveState === "saved"
                    ? "var(--success)"
                    : saveState === "error"
                      ? "var(--danger)"
                      : "var(--accent)",
                width: 5,
                height: 5,
              }}
            />
            {saveState === "saved" && "All changes saved"}
            {saveState === "dirty" && "Editing…"}
            {saveState === "saving" && "Saving…"}
            {saveState === "error" && (
              <button className="link-underline" onClick={saveNow}>
                Save failed — retry
              </button>
            )}
          </span>
          <Link
            href={project ? `/ai?projectId=${project.id}&boardId=${board.id}` : `/ai?boardId=${board.id}`}
            className="btn btn-sm"
          >
            <Sparkles size={12} /> Ask AI
          </Link>
        </div>
      </div>

      <div
        ref={rootRef}
        className="canvas-root"
        style={{
          backgroundSize: `${24 * viewport.zoom}px ${24 * viewport.zoom}px`,
          backgroundPosition: `${viewport.x}px ${viewport.y}px`,
        }}
        onPointerDown={(event) => {
          if (event.target !== rootRef.current || event.button !== 0) return;
          setSelectedId(null);
          setDrag({
            kind: "pan",
            startX: event.clientX,
            startY: event.clientY,
            originX: viewport.x,
            originY: viewport.y,
          });
        }}
      >
        <div
          className="canvas-world"
          style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})` }}
        >
          {elements.map((el) => (
            <CanvasElement
              key={el.id}
              el={el}
              selected={el.id === selectedId}
              autoFocus={el.id === focusId}
              onSelect={selectElement}
              onPointerDownCard={(event) => {
                if (event.button !== 0) return;
                if (isInteractive(event.target)) {
                  selectElement(el.id);
                  event.stopPropagation();
                  return;
                }
                event.preventDefault();
                event.stopPropagation();
                startMove(el, event);
              }}
              onStartMove={(event) => {
                if (event.button !== 0) return;
                event.preventDefault();
                event.stopPropagation();
                startMove(el, event);
              }}
              onStartResize={(event) => {
                selectElement(el.id);
                setDrag({
                  kind: "resize",
                  id: el.id,
                  startX: event.clientX,
                  startY: event.clientY,
                  originW: el.width,
                  originH: el.height,
                  zoom: viewport.zoom,
                });
              }}
              onDelete={() => removeElement(el.id)}
              onPatch={(patch) => patchElement(el.id, patch)}
              onPatchContent={(patch) => patchContent(el.id, patch)}
            />
          ))}
        </div>

        {elements.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div
              className="pointer-events-auto text-center p-8 rounded-xl"
              style={{ background: "var(--bg-soft)", border: "1px solid var(--line)", maxWidth: 380 }}
            >
              <h3 className="section-title mb-2">A blank board is a good start</h3>
              <p className="body-copy mb-5" style={{ fontSize: 13.5 }}>
                Add a note, drop in a reference, or write the first direction. Everything saves to this machine.
              </p>
              <div className="flex gap-2 justify-center">
                <button className="btn btn-primary btn-sm" onClick={() => addElement("note")}>
                  <StickyNote size={13} /> Add a note
                </button>
                <button className="btn btn-sm" onClick={() => fileRef.current?.click()}>
                  <ImageIcon size={13} /> Add an image
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="canvas-toolbar" role="toolbar" aria-label="Add elements">
          <ToolButton label="Note" onClick={() => addElement("note")}>
            <StickyNote size={16} />
          </ToolButton>
          <ToolButton label="Heading" onClick={() => addElement("heading")}>
            <Type size={16} />
          </ToolButton>
          <ToolButton label="Image" onClick={() => fileRef.current?.click()}>
            {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImageIcon size={16} />}
          </ToolButton>
          <ToolButton label="Link" onClick={() => addElement("link")}>
            <Link2 size={16} />
          </ToolButton>
          <ToolButton label="Checklist" onClick={() => addElement("checklist")}>
            <ListChecks size={16} />
          </ToolButton>
          <ToolButton label="Palette" onClick={() => addElement("palette")}>
            <PaletteIcon size={16} />
          </ToolButton>
          <ToolButton label="Divider" onClick={() => addElement("divider")}>
            <Minus size={16} />
          </ToolButton>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={uploadImage}
          />
        </div>

        <div className="absolute left-4 bottom-5 hidden lg:flex flex-col gap-1 text-[10.5px]" style={{ color: "var(--faint)" }}>
          <span>Drag empty space to pan · ⌘ + scroll to zoom</span>
          <span>Delete removes the selected element · ⌘Z undo</span>
        </div>

        <div className="canvas-hud">
          <button className="icon-btn" onClick={undo} disabled={historyRef.current.index === 0} aria-label="Undo">
            <Undo2 size={14} />
          </button>
          <button
            className="icon-btn"
            onClick={redo}
            disabled={historyRef.current.index >= historyLen - 1}
            aria-label="Redo"
          >
            <Redo2 size={14} />
          </button>
          <span className="w-px h-4 mx-1" style={{ background: "var(--line)" }} />
          <button className="icon-btn" onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out">
            <ZoomOut size={14} />
          </button>
          <span className="text-[11px] w-10 text-center" style={{ color: "var(--muted)" }}>
            {Math.round(viewport.zoom * 100)}%
          </span>
          <button className="icon-btn" onClick={() => zoomBy(1.2)} aria-label="Zoom in">
            <ZoomIn size={14} />
          </button>
          <button className="icon-btn" onClick={fitView} aria-label="Fit board">
            <Maximize2 size={13} />
          </button>
        </div>
      </div>
    </>
  );
}

function ToolButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button className="canvas-tool" onClick={onClick} title={label}>
      {children}
      <span>{label}</span>
    </button>
  );
}

function CanvasElement({
  el,
  selected,
  autoFocus,
  onSelect,
  onPointerDownCard,
  onStartMove,
  onStartResize,
  onDelete,
  onPatch,
  onPatchContent,
}: {
  el: BoardElementDTO;
  selected: boolean;
  autoFocus: boolean;
  onSelect: (id: string) => void;
  onPointerDownCard: (event: React.PointerEvent) => void;
  onStartMove: (event: React.PointerEvent) => void;
  onStartResize: (event: React.PointerEvent) => void;
  onDelete: () => void;
  onPatch: (patch: Partial<BoardElementDTO>) => void;
  onPatchContent: (patch: Partial<ElementContent>) => void;
}) {
  const isText = el.type === "note";
  return (
    <div
      className={`canvas-el group ${el.type === "heading" ? "canvas-el-heading" : ""} ${
        el.type === "divider" ? "canvas-el-divider" : ""
      }`}
      data-selected={selected}
      style={{
        left: el.x,
        top: el.y,
        width: el.width,
        height: el.height,
        zIndex: el.zIndex,
        background:
          isText ? "color-mix(in srgb, var(--accent) 8%, var(--bg-elev))" : undefined,
      }}
      onPointerDown={onPointerDownCard}
      onDoubleClick={() => onSelect(el.id)}
    >
      <button
        className="el-handle"
        aria-label="Drag element"
        onPointerDown={(event) => {
          event.stopPropagation();
          event.preventDefault();
          onStartMove(event);
        }}
      >
        <GripHorizontal size={12} />
      </button>
      {selected && (
        <button
          className="el-delete"
          aria-label="Delete element"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onDelete();
          }}
        >
          <Trash2 size={11} />
        </button>
      )}

      {el.type === "note" && (
        <textarea
          className="canvas-el-input"
          style={{ height: "100%", padding: "13px 14px", fontSize: 13.5, lineHeight: 1.55, color: "var(--text-soft)" }}
          value={el.content.text ?? ""}
          placeholder="Write a note…"
          autoFocus={autoFocus}
          onChange={(event) => onPatchContent({ text: event.target.value })}
        />
      )}

      {el.type === "heading" && (
        <textarea
          className="canvas-el-input serif"
          style={{
            height: "100%",
            padding: "8px 12px",
            fontSize: 26,
            lineHeight: 1.1,
            letterSpacing: "-0.01em",
            color: "var(--text)",
            overflow: "hidden",
          }}
          value={el.content.text ?? ""}
          placeholder="Heading"
          autoFocus={autoFocus}
          onChange={(event) => onPatchContent({ text: event.target.value })}
        />
      )}

      {el.type === "image" && (
        <div className="flex flex-col h-full">
          {el.content.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={el.content.src}
              alt={el.content.caption || "Board reference"}
              draggable={false}
              style={{ width: "100%", flex: 1, objectFit: "cover", minHeight: 0, pointerEvents: "none" }}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center" style={{ color: "var(--faint)" }}>
              <ImageIcon size={22} />
            </div>
          )}
          <input
            className="canvas-el-input"
            style={{
              flex: "none",
              height: 34,
              padding: "0 10px",
              fontSize: 11.5,
              borderTop: "1px solid var(--line)",
              color: "var(--text-soft)",
            }}
            value={el.content.caption ?? ""}
            placeholder="Caption — what do you want from this reference?"
            onChange={(event) => onPatchContent({ caption: event.target.value })}
          />
        </div>
      )}

      {el.type === "link" && (
        <div className="p-3.5 flex flex-col gap-1.5 h-full">
          <input
            className="canvas-el-input"
            style={{ fontSize: 14.5, fontWeight: 600, color: "var(--text)" }}
            value={el.content.title ?? ""}
            placeholder="Link title"
            autoFocus={autoFocus}
            onChange={(event) => onPatchContent({ title: event.target.value })}
          />
          <div className="flex items-center gap-1.5">
            <Link2 size={11} style={{ color: "var(--faint)", flex: "none" }} />
            <input
              className="canvas-el-input"
              style={{ fontSize: 11.5, color: "var(--muted)" }}
              value={el.content.url ?? ""}
              placeholder="https://"
              onChange={(event) => onPatchContent({ url: event.target.value })}
            />
            {el.content.url && (
              <a
                href={safeUrl(el.content.url)}
                target="_blank"
                rel="noreferrer"
                aria-label="Open link"
                style={{ color: "var(--accent)", flex: "none" }}
                onPointerDown={(event) => event.stopPropagation()}
              >
                <ExternalLink size={12} />
              </a>
            )}
          </div>
          <textarea
            className="canvas-el-input"
            style={{ flex: 1, fontSize: 11.5, color: "var(--muted)", lineHeight: 1.5, resize: "none" }}
            value={el.content.description ?? ""}
            placeholder="Why does this matter?"
            onChange={(event) => onPatchContent({ description: event.target.value })}
          />
        </div>
      )}

      {el.type === "checklist" && (
        <div className="flex flex-col h-full p-3">
          <input
            className="canvas-el-input"
            style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 6 }}
            value={el.content.title ?? ""}
            placeholder="Checklist"
            autoFocus={autoFocus}
            onChange={(event) => onPatchContent({ title: event.target.value })}
          />
          <div className="flex-1 overflow-auto" data-no-drag>
            {(el.content.items ?? []).map((item) => (
              <div key={item.id} className="flex items-start gap-2 py-1">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={item.done}
                  onChange={() =>
                    onPatchContent({
                      items: (el.content.items ?? []).map((i) => (i.id === item.id ? { ...i, done: !i.done } : i)),
                    })
                  }
                />
                <input
                  className="canvas-el-input"
                  style={{
                    fontSize: 12,
                    color: item.done ? "var(--faint)" : "var(--text-soft)",
                    textDecoration: item.done ? "line-through" : "none",
                  }}
                  value={item.text}
                  placeholder="Item"
                  onChange={(event) =>
                    onPatchContent({
                      items: (el.content.items ?? []).map((i) =>
                        i.id === item.id ? { ...i, text: event.target.value } : i,
                      ),
                    })
                  }
                />
                <button
                  className="opacity-0 group-hover:opacity-60 hover:!opacity-100"
                  style={{ color: "var(--faint)", flex: "none" }}
                  aria-label="Remove item"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() =>
                    onPatchContent({ items: (el.content.items ?? []).filter((i) => i.id !== item.id) })
                  }
                >
                  <X size={11} />
                </button>
              </div>
            ))}
          </div>
          <button
            className="text-[11px] mt-1 text-left"
            style={{ color: "var(--accent)" }}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() =>
              onPatchContent({
                items: [...(el.content.items ?? []), { id: crypto.randomUUID(), text: "", done: false }],
              })
            }
          >
            + Add item
          </button>
        </div>
      )}

      {el.type === "palette" && (
        <div className="flex flex-col h-full p-3 gap-2">
          <input
            className="canvas-el-input"
            style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text)" }}
            value={el.content.title ?? ""}
            placeholder="Palette"
            autoFocus={autoFocus}
            onChange={(event) => onPatchContent({ title: event.target.value })}
          />
          <div className="flex gap-1 flex-1 min-h-0">
            {(el.content.colors ?? []).map((color, index) => (
              <label
                key={`${color}-${index}`}
                className="relative flex-1 rounded-md overflow-hidden cursor-pointer"
                style={{ background: color, minWidth: 18 }}
                title={color}
              >
                <input
                  type="color"
                  value={color}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  onChange={(event) =>
                    onPatchContent({
                      colors: (el.content.colors ?? []).map((c, i) => (i === index ? event.target.value : c)),
                    })
                  }
                />
              </label>
            ))}
            {(el.content.colors ?? []).length < 8 && (
              <button
                className="w-7 rounded-md flex items-center justify-center"
                style={{ border: "1px dashed var(--line-strong)", color: "var(--faint)" }}
                aria-label="Add color"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() =>
                  onPatchContent({ colors: [...(el.content.colors ?? []), "#888888"] })
                }
              >
                <Plus size={12} />
              </button>
            )}
          </div>
          <div className="flex justify-between text-[9.5px]" style={{ color: "var(--faint)" }}>
            {(el.content.colors ?? []).slice(0, 4).map((c, i) => (
              <span key={i}>{c.toUpperCase()}</span>
            ))}
          </div>
        </div>
      )}

      {el.type === "divider" && (
        <div className="flex items-center gap-3 h-full px-2">
          <span className="flex-1 h-px" style={{ background: "var(--line-strong)" }} />
          <input
            className="canvas-el-input text-center"
            style={{ width: 150, fontSize: 10.5, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)" }}
            value={el.content.label ?? ""}
            placeholder="Section"
            autoFocus={autoFocus}
            onChange={(event) => onPatchContent({ label: event.target.value })}
          />
          <span className="flex-1 h-px" style={{ background: "var(--line-strong)" }} />
        </div>
      )}

      <div
        className="canvas-handle"
        data-resize-handle
        onPointerDown={(event) => {
          event.stopPropagation();
          event.preventDefault();
          onStartResize(event);
        }}
      />
    </div>
  );
}
