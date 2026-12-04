"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { formatDate, isOverdue } from "@/lib/constants";

export interface TaskItem {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  projectId: string | null;
  projectTitle?: string | null;
}

export function TaskList({
  initialTasks,
  showProject = false,
  allowAdd = false,
  newTaskProjectId = null,
  emptyText = "No open tasks.",
}: {
  initialTasks: TaskItem[];
  showProject?: boolean;
  allowAdd?: boolean;
  newTaskProjectId?: string | null;
  emptyText?: string;
}) {
  const router = useRouter();
  const [tasks, setTasks] = useState(initialTasks);
  const [busy, setBusy] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  async function toggle(task: TaskItem) {
    const nextStatus = task.status === "done" ? "todo" : "done";
    setBusy(task.id);
    setError("");
    const previous = tasks;
    setTasks((list) => list.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Could not update the task");
      router.refresh();
    } catch (err) {
      setTasks(previous);
      setError(err instanceof Error ? err.message : "Could not update the task");
    } finally {
      setBusy(null);
    }
  }

  async function remove(task: TaskItem) {
    if (!window.confirm(`Delete “${task.title}”?`)) return;
    const previous = tasks;
    setTasks((list) => list.filter((t) => t.id !== task.id));
    try {
      const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Could not delete the task");
      router.refresh();
    } catch (err) {
      setTasks(previous);
      setError(err instanceof Error ? err.message : "Could not delete the task");
    }
  }

  async function add(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setAdding(true);
    setError("");
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed, projectId: newTaskProjectId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not add the task");
      setTasks((list) => [
        ...list,
        {
          id: data.task.id,
          title: data.task.title,
          status: data.task.status,
          priority: data.task.priority,
          dueDate: data.task.dueDate,
          projectId: data.task.projectId,
        },
      ]);
      setTitle("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add the task");
    } finally {
      setAdding(false);
    }
  }

  return (
    <div>
      {tasks.length === 0 ? (
        <p className="text-[13px] py-2" style={{ color: "var(--faint)" }}>
          {emptyText}
        </p>
      ) : (
        <div>
          {tasks.map((task) => (
            <div className="task-row group" key={task.id}>
              <input
                className="checkbox"
                type="checkbox"
                checked={task.status === "done"}
                disabled={busy === task.id}
                onChange={() => toggle(task)}
                aria-label={`Mark ${task.title} ${task.status === "done" ? "open" : "done"}`}
              />
              <div className="min-w-0 flex-1">
                <div
                  className="text-[13.5px] leading-snug"
                  style={{
                    color: task.status === "done" ? "var(--faint)" : "var(--text-soft)",
                    textDecoration: task.status === "done" ? "line-through" : "none",
                  }}
                >
                  {task.title}
                </div>
                <div className="flex items-center gap-2.5 mt-1 text-[11px]" style={{ color: "var(--faint)" }}>
                  {showProject && task.projectId && (
                    <Link href={`/projects/${task.projectId}`} className="link-underline truncate">
                      {task.projectTitle ?? "Project"}
                    </Link>
                  )}
                  {task.dueDate && (
                    <span style={{ color: isOverdue(task.dueDate) && task.status !== "done" ? "var(--danger)" : undefined }}>
                      {isOverdue(task.dueDate) && task.status !== "done" ? "Overdue · " : "Due "}
                      {formatDate(task.dueDate)}
                    </span>
                  )}
                  {task.priority === "high" && task.status !== "done" && (
                    <span style={{ color: "var(--accent)" }}>High</span>
                  )}
                </div>
              </div>
              <button
                className="icon-btn opacity-0 group-hover:opacity-100"
                onClick={() => remove(task)}
                aria-label={`Delete ${task.title}`}
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      {allowAdd && (
        <form onSubmit={add} className="flex gap-2 mt-3">
          <input
            className="input"
            style={{ height: 32, fontSize: 13 }}
            placeholder="Add a task…"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={300}
          />
          <button className="btn btn-sm" type="submit" disabled={!title.trim() || adding}>
            <Plus size={13} /> Add
          </button>
        </form>
      )}
      {error && (
        <p className="mt-2 text-[12px]" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      )}
    </div>
  );
}
