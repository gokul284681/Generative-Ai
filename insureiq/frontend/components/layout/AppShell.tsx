"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Bot,
  CheckSquare,
  ClipboardCheck,
  Database,
  FilePlus2,
  FileSearch,
  FileSpreadsheet,
  FolderArchive,
  GitBranch,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  UploadCloud,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";
import { CharacterExperienceEngine } from "@/character-engine/CharacterExperienceEngine";
import { useAppStore } from "@/stores/useAppStore";

const NAV_ITEMS = [
  { label: "Overview Dashboard", href: "/dashboard", icon: LayoutDashboard, group: "Core" },
  { label: "Submission Management", href: "/submissions", icon: FileSpreadsheet, group: "Submissions" },
  { label: "Create Submission", href: "/submissions/create", icon: FilePlus2, group: "Submissions" },
  { label: "Document Intake", href: "/documents/intake", icon: UploadCloud, group: "Documents" },
  { label: "Batch Upload", href: "/documents/batch", icon: Layers, group: "Documents" },
  { label: "Document Processing", href: "/documents/processing", icon: FileSearch, group: "Documents" },
  { label: "Document Classification", href: "/documents/classification", icon: Database, group: "Documents" },
  { label: "Data Extraction", href: "/documents/extraction", icon: Activity, group: "Documents" },
  { label: "Quality Control", href: "/quality-control", icon: ClipboardCheck, group: "Quality & Audit" },
  { label: "Exception Management", href: "/exceptions", icon: ShieldAlert, group: "Quality & Audit" },
  { label: "Underwriting Workspace", href: "/underwriting", icon: ShieldCheck, group: "Underwriting" },
  { label: "Approval Centre", href: "/approvals", icon: CheckSquare, group: "Underwriting" },
  { label: "AI Agent Command Centre", href: "/ai-agents", icon: Bot, group: "AI & Automation" },
  { label: "Workflow Designer", href: "/workflows", icon: GitBranch, group: "AI & Automation" },
  { label: "Document Repository", href: "/repository", icon: FolderArchive, group: "Documents" },
  { label: "Communication Centre", href: "/communications", icon: Bell, group: "Platform" },
  { label: "Analytics and Reports", href: "/analytics", icon: BarChart3, group: "Intelligence" },
  { label: "InsureIQ AI Assistant", href: "/assistant", icon: MessageSquare, group: "AI & Automation" },
  { label: "Gamification and Learning", href: "/gamification", icon: Award, group: "Learning" },
  { label: "Character Gallery", href: "/characters", icon: Users, group: "Experience" },
  { label: "Audit Trail", href: "/audit", icon: ShieldCheck, group: "Quality & Audit" },
  { label: "Administration", href: "/administration", icon: Settings, group: "Platform" },
  { label: "User Profile", href: "/profile", icon: UserIcon, group: "Platform" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    token,
    theme,
    setTheme,
    companionsVisible,
    setCompanionsVisible,
    logout,
  } = useAppStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const storedTok = localStorage.getItem("insureiq_token");
    if (!token && !storedTok && pathname !== "/login") {
      router.replace("/login");
    }
  }, [hydrated, token, pathname, router]);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Unified Left Navigation Rail */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200/80 bg-white/95 backdrop-blur transition-transform dark:border-slate-800/80 dark:bg-slate-950/95 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-5 dark:border-slate-800/80">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 font-black text-white shadow-md">
              IQ
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">INSUREIQ</div>
              <div className="text-[10px] font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Commercial AI Cloud
              </div>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3" aria-label="Unified InsureIQ Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200/80 p-3 dark:border-slate-800/80">
          {user && (
            <div className="mb-2 rounded-xl bg-slate-100/80 p-2.5 dark:bg-slate-900/90">
              <div className="truncate text-xs font-semibold">{user.full_name}</div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="capitalize">{user.role.replace("_", " ")}</span>
                <span>Lvl {user.level} • {user.xp} XP</span>
              </div>
            </div>
          )}
          <button
            onClick={() => {
              logout();
              router.push("/login");
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/85 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex sm:items-center sm:gap-2">
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                Human-Governed AI
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Unified Commercial Insurance Platform • 9 Character Universes
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCompanionsVisible(!companionsVisible)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                companionsVisible
                  ? "border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300"
                  : "border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              }`}
              title="Toggle contextual character companion"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {companionsVisible ? "Companions On" : "Companions Off"}
              </span>
            </button>

            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
              aria-label="Toggle light or dark theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              href="/communications"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>

      {/* Centralized Character Experience Engine Overlay */}
      <CharacterExperienceEngine />
    </div>
  );
}
