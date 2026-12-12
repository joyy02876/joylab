"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FolderOpen,
  House,
  LayoutGrid,
  Menu,
  Search,
  Settings,
  Sparkles,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { CommandPalette } from "@/components/command-palette";
import { ThemeToggle } from "@/components/theme-toggle";
import { AiStatusBadge } from "@/components/ai-status-badge";
import type { AiConfigStatus } from "@/lib/types";

const NAV = [
  { href: "/", label: "Home", icon: House },
  { href: "/projects", label: "Projects", icon: FolderOpen },
  { href: "/boards", label: "Boards", icon: LayoutGrid },
  { href: "/ai", label: "AI Studio", icon: Sparkles },
  { href: "/clients", label: "Clients", icon: Users },
];

function sectionName(pathname: string): string {
  if (pathname === "/") return "Home";
  if (pathname.startsWith("/projects")) return pathname.split("/").length > 2 ? "Project" : "Projects";
  if (pathname.startsWith("/boards")) return pathname.split("/").length > 2 ? "Board" : "Boards";
  if (pathname.startsWith("/ai")) return "AI Studio";
  if (pathname.startsWith("/clients")) return "Clients";
  if (pathname.startsWith("/settings")) return "Settings";
  if (pathname.startsWith("/profile")) return "Profile";
  if (pathname.startsWith("/welcome")) return "Welcome";
  return "Workspace";
}

interface ShellProfile {
  name: string;
  role: string;
  initials: string;
}

export function AppShell({
  workspaceName,
  profile,
  aiConfig,
  hosted,
  children,
}: {
  workspaceName: string;
  profile: ShellProfile;
  aiConfig: AiConfigStatus;
  hosted: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="shell">
      <aside className="sidebar" data-open={sidebarOpen}>
        <div className="flex items-center justify-between">
          <Link href="/" className="brand" aria-label="JOY LAB home">
            JOY LAB <span>creative OS</span>
          </Link>
          <button
            className="icon-btn mobile-only"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        <div className="workspace-chip">
          <div className="kicker">Workspace</div>
          <p>{workspaceName}</p>
        </div>

        <nav className="nav-group" aria-label="Primary">
          <div className="nav-group-title">Workspace</div>
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className="nav-link" data-active={active}>
                <item.icon size={16} strokeWidth={1.7} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-foot">
          <div className="px-2.5 flex items-center justify-between">
            <AiStatusBadge config={aiConfig} />
            <ThemeToggle />
          </div>
          <Link href="/profile" className="profile-chip" data-active={pathname.startsWith("/profile")}>
            <span className="avatar">{profile.initials || <UserRound size={13} />}</span>
            <span className="profile-meta">
              <span className="profile-name">{profile.name || "Your profile"}</span>
              <span className="profile-role">{profile.role || "Add your name & role"}</span>
            </span>
          </Link>
          <Link href="/settings" className="nav-link" data-active={pathname.startsWith("/settings")}>
            <Settings size={16} strokeWidth={1.7} />
            Settings
          </Link>
          <p className="px-2.5 text-[10px] leading-relaxed" style={{ color: "var(--faint)" }}>
            {hosted
              ? "Hosted workspace. Your data lives in your own database."
              : "Local-first. Your boards live on this machine."}
          </p>
        </div>
      </aside>

      {sidebarOpen && (
        <button className="sidebar-scrim" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="main">
        <header className="topbar">
          <div className="flex items-center gap-3 min-w-0">
            <button
              className="icon-btn mobile-only"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={17} />
            </button>
            <div className="topbar-crumb">
              {workspaceName} <span className="mx-1 opacity-50">/</span> {sectionName(pathname)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <AiStatusBadge config={aiConfig} />
            <button className="search-trigger" onClick={() => setPaletteOpen(true)} aria-label="Search everything">
              <Search size={13} />
              <span className="hidden sm:inline">Search everything</span>
              <kbd>⌘K</kbd>
            </button>
          </div>
        </header>
        <main className="main">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
