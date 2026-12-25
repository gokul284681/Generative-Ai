import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  Bot,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  FilePlus2,
  FileSearch,
  FolderKanban,
  Gavel,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Workflow,
  X,
  Zap,
} from 'lucide-react';
import { ROLE_PROFILES } from '../data/mockUniverse';
import { useUniverse } from '../context/UniverseContext';
import type { RoleId, ScreenId } from '../types/iiu';
import { ConfettiBurst, XPToastOverlay } from './ui/GamificationUI';

interface NavItem {
  id: ScreenId;
  label: string;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'core' | 'lifecycle' | 'governance';
  badge?: string;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    theme,
    toggleTheme,
    reducedMotion,
    toggleReducedMotion,
    soundEnabled,
    toggleSound,
    gamificationEnabled,
    activeRole,
    setActiveRole,
    activeScreen,
    setActiveScreen,
    xp,
    streakDays,
    levelInfo,
    qcQueue,
    exceptions,
    submissions,
    confettiKey,
  } = useUniverse();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const pendingQcCount = qcQueue.filter((q) => q.status === 'Pending').length;
  const openExCount = exceptions.filter((e) => e.status !== 'Resolved').length;

  const navItems: NavItem[] = useMemo(
    () => [
      { id: 'dashboard', label: '3D Home Dashboard', short: 'Home', icon: LayoutDashboard, group: 'core' },
      { id: 'batch_centre', label: 'Batch Command Centre', short: 'Batch', icon: Activity, group: 'core', badge: 'Live' },
      { id: 'ai_workspace', label: 'AI Doc Workspace', short: 'Doc AI', icon: FileSearch, group: 'core' },
      {
        id: 'qc_review',
        label: 'QC Review Workspace',
        short: 'QC',
        icon: CheckSquare,
        group: 'core',
        badge: pendingQcCount > 0 ? String(pendingQcCount) : undefined,
      },
      { id: 'ai_assistant', label: 'Aria AI & Rewards', short: 'Aria', icon: Bot, group: 'core' },
      { id: 'achievements', label: 'Achievements Centre', short: 'Badges', icon: Award, group: 'core' },

      { id: 'submissions', label: 'Submissions', short: 'Subs', icon: FolderKanban, group: 'lifecycle' },
      { id: 'create_submission', label: 'Create Submission', short: 'New Sub', icon: FilePlus2, group: 'lifecycle' },
      { id: 'upload_centre', label: '3D Upload Centre', short: 'Upload', icon: CloudUpload, group: 'lifecycle' },
      {
        id: 'exceptions',
        label: 'Exception Centre',
        short: 'Alerts',
        icon: AlertTriangle,
        group: 'lifecycle',
        badge: openExCount > 0 ? String(openExCount) : undefined,
      },
      { id: 'underwriting', label: 'Underwriting', short: 'UW', icon: Shield, group: 'lifecycle' },
      { id: 'approval_centre', label: 'Approval Centre', short: 'Approve', icon: Gavel, group: 'lifecycle' },
      { id: 'workflow_designer', label: 'AI Workflow Designer', short: 'Flows', icon: Workflow, group: 'lifecycle' },

      { id: 'analytics', label: 'Analytics & ROI', short: 'Metrics', icon: BarChart3, group: 'governance' },
      { id: 'admin_audit', label: 'Admin & Audit', short: 'Admin', icon: Settings, group: 'governance' },
    ],
    [pendingQcCount, openExCount],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const roleProfile = ROLE_PROFILES[activeRole];

  const searchMatches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return submissions.slice(0, 4);
    return submissions.filter(
      (s) =>
        s.id.toLowerCase().includes(q) ||
        s.insuredName.toLowerCase().includes(q) ||
        s.broker.toLowerCase().includes(q) ||
        s.product.toLowerCase().includes(q),
    );
  }, [searchTerm, submissions]);

  const handleNavSelect = (id: ScreenId) => {
    setActiveScreen(id);
    setMobileOpen(false);
  };

  const renderGroup = (group: NavItem['group'], heading: string) => {
    const items = navItems.filter((item) => item.group === group);
    return (
      <div className="mb-4">
        {!collapsed && (
          <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            {heading}
          </div>
        )}
        <div className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavSelect(item.id)}
                title={item.label}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-all ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25'
                    : 'text-[var(--text-secondary)] hover:bg-blue-500/10 hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-blue-600 dark:text-cyan-400'}`} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && item.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      active
                        ? 'bg-white/20 text-white'
                        : item.badge === 'Live'
                          ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen iiu-atmosphere flex flex-col">
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-blue-600 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to workspace content
      </a>

      {/* Top Enterprise Control Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3 px-3 sm:px-5 py-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-blue-500/10"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleNavSelect('dashboard')}
              className="flex items-center gap-2.5 text-left group"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-blue-600/25 group-hover:scale-105 transition-transform">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="hidden sm:block">
                <div className="text-sm font-display font-extrabold tracking-tight text-[var(--text-primary)]">
                  Insurance Intelligence Universe
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  3D Commercial Document AI • {roleProfile.department}
                </div>
              </div>
            </button>
          </div>

          {/* Search & Controls */}
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden md:flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:border-blue-500/40"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search submissions & docs...</span>
              <kbd className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-mono-code">
                Ctrl+K
              </kbd>
            </button>

            {/* Role Switcher across all 10 roles */}
            <label className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs">
              <span className="hidden xl:inline text-[11px] font-semibold text-[var(--text-muted)]">Role:</span>
              <select
                aria-label="Switch user role"
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as RoleId)}
                className="bg-transparent font-semibold text-[var(--text-primary)] focus:outline-none cursor-pointer"
              >
                {(Object.keys(ROLE_PROFILES) as RoleId[]).map((rId) => (
                  <option key={rId} value={rId} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                    {ROLE_PROFILES[rId].label}
                  </option>
                ))}
              </select>
            </label>

            {/* Gamification XP & Level Pill */}
            {gamificationEnabled && (
              <button
                type="button"
                onClick={() => handleNavSelect('achievements')}
                title="Open Achievements & XP Ledger"
                className="hidden sm:flex items-center gap-2 rounded-xl border border-purple-500/25 bg-gradient-to-r from-blue-600/10 via-purple-600/10 to-cyan-500/10 px-3 py-1.5 text-xs hover:border-purple-500/50 transition-colors"
              >
                <Zap className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span className="font-bold text-[var(--text-primary)]">{xp.toLocaleString()} XP</span>
                <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-purple-600/15 text-purple-700 dark:text-purple-300 font-semibold">
                  {levelInfo.current.name}
                </span>
                <span className="hidden xl:inline text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  • {streakDays}d Protected
                </span>
              </button>
            )}

            {/* Accessibility & Sensory Controls */}
            <button
              type="button"
              onClick={toggleReducedMotion}
              aria-pressed={reducedMotion}
              title={reducedMotion ? 'Reduced Motion: ON' : 'Reduced Motion: OFF'}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors ${
                reducedMotion
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-blue-500/40'
              }`}
            >
              {reducedMotion ? 'Motion: Reduced' : '3D Motion'}
            </button>

            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundEnabled}
              title={soundEnabled ? 'Sound Feedback: ON' : 'Sound Feedback: OFF (Default)'}
              className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-blue-500/40"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-blue-600" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-blue-500/40"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Collapsible Rail */}
        <aside
          aria-label="Primary navigation"
          className={`hidden lg:flex flex-col shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl transition-all duration-200 ${
            collapsed ? 'w-[70px]' : 'w-64'
          }`}
        >
          <div className="flex-1 overflow-y-auto p-3">
            {renderGroup('core', 'Flagship Experience')}
            {renderGroup('lifecycle', 'Commercial Lifecycle')}
            {renderGroup('governance', 'Analytics & Governance')}
          </div>
          <div className="p-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
            {!collapsed && (
              <span className="text-[11px] text-[var(--text-muted)] truncate">WCAG 2.2 AA • Audit Ready</span>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-lg hover:bg-blue-500/10 text-[var(--text-muted)]"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
            <div className="relative z-10 w-72 max-w-[85vw] bg-[var(--bg-surface)] h-full overflow-y-auto p-4 shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <span className="font-display font-bold text-sm">Navigation</span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  className="p-1.5 rounded-lg hover:bg-slate-500/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderGroup('core', 'Flagship Experience')}
              {renderGroup('lifecycle', 'Commercial Lifecycle')}
              {renderGroup('governance', 'Analytics & Governance')}
            </div>
          </div>
        )}

        {/* Main Screen Container */}
        <main id="main-workspace" className="flex-1 min-w-0 p-4 sm:p-6 pb-20 lg:pb-8 overflow-x-hidden">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Quick Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] backdrop-blur-xl flex justify-around py-1.5"
      >
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavSelect(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-semibold ${
                active ? 'text-blue-600 dark:text-cyan-400' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.short}</span>
            </button>
          );
        })}
      </nav>

      {/* Global Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/60 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Global submission and document search"
            className="w-full max-w-xl rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border-subtle)]">
              <Search className="w-4 h-4 text-blue-600" />
              <input
                autoFocus
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Jump to submission ID, insured name, broker, or product..."
                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Esc
              </button>
            </div>
            <div className="p-2 max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]">
              {searchMatches.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setActiveScreen('ai_workspace');
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left rounded-xl hover:bg-blue-500/10"
                >
                  <div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      {sub.id} • {sub.insuredName}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {sub.broker} • {sub.product}
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-cyan-300">
                    {sub.status}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfettiBurst triggerKey={confettiKey} />
      <XPToastOverlay />
    </div>
  );
};
