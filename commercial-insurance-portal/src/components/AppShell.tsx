import React, { useState } from 'react';
import {
  Activity,
  Archive,
  BarChart3,
  Bell,
  Bot,
  CheckSquare,
  ChevronRight,
  FileCheck2,
  FilePlus2,
  FileSearch,
  FolderKanban,
  GitBranch,
  HelpCircle,
  Home,
  Inbox,
  Layers,
  Menu,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Star,
  Sun,
  Upload,
} from 'lucide-react';
import { ROLE_NAV_ACCESS, ROLES } from '../data/mockData';
import type { NavId, UserRole } from '../types/portal';

interface NavConfig {
  id: NavId;
  label: string;
  section: 'Workspace' | 'Processing & Review' | 'Governance & Admin';
  icon: React.ReactNode;
  badge?: number;
}

interface AppShellProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  activeNav: NavId;
  onNavigate: (nav: NavId) => void;
  onOpenSearch: () => void;
  rightPanelOpen: boolean;
  onToggleRightPanel: () => void;
  badges: {
    submissions: number;
    exceptions: number;
    qc: number;
    approvals: number;
    unreadMsgs: number;
  };
  children: React.ReactNode;
  contextPanel: React.ReactNode;
}

export function AppShell({
  role,
  onRoleChange,
  theme,
  onToggleTheme,
  activeNav,
  onNavigate,
  onOpenSearch,
  rightPanelOpen,
  onToggleRightPanel,
  badges,
  children,
  contextPanel,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [workspaceOrg, setWorkspaceOrg] = useState('US Commercial Lines · East');
  const [showNotifs, setShowNotifs] = useState(false);

  const navItems: NavConfig[] = [
    { id: 'home', label: 'Home', section: 'Workspace', icon: <Home size={18} /> },
    { id: 'submissions', label: 'Submissions', section: 'Workspace', icon: <FolderKanban size={18} />, badge: badges.submissions },
    { id: 'work-queue', label: 'My Work Queue', section: 'Workspace', icon: <Inbox size={18} />, badge: badges.qc + badges.exceptions },
    { id: 'upload', label: 'Document Upload', section: 'Workspace', icon: <Upload size={18} /> },
    { id: 'doc-processing', label: 'Document Processing', section: 'Processing & Review', icon: <FileSearch size={18} /> },
    { id: 'batch', label: 'Batch Processing', section: 'Processing & Review', icon: <Layers size={18} /> },
    { id: 'qc', label: 'Quality Control', section: 'Processing & Review', icon: <CheckSquare size={18} />, badge: badges.qc },
    { id: 'underwriting', label: 'Underwriting', section: 'Processing & Review', icon: <FileCheck2 size={18} /> },
    { id: 'approval', label: 'Approval Centre', section: 'Processing & Review', icon: <ShieldCheck size={18} />, badge: badges.approvals },
    { id: 'ai-exceptions', label: 'AI & Exceptions', section: 'Governance & Admin', icon: <Bot size={18} />, badge: badges.exceptions },
    { id: 'workflow-designer', label: 'Workflow Designer', section: 'Governance & Admin', icon: <GitBranch size={18} /> },
    { id: 'communication', label: 'Communication', section: 'Governance & Admin', icon: <MessageSquare size={18} />, badge: badges.unreadMsgs },
    { id: 'analytics', label: 'Analytics', section: 'Governance & Admin', icon: <BarChart3 size={18} /> },
    { id: 'repository', label: 'Document Repository', section: 'Governance & Admin', icon: <Archive size={18} /> },
    { id: 'audit', label: 'Audit Trail', section: 'Governance & Admin', icon: <Activity size={18} /> },
    { id: 'admin', label: 'Administration', section: 'Governance & Admin', icon: <Settings size={18} /> },
  ];

  const allowedSet = new Set(ROLE_NAV_ACCESS[role]);
  const visibleItems = navItems.filter((item) => allowedSet.has(item.id));
  const sections = ['Workspace', 'Processing & Review', 'Governance & Admin'] as const;

  const canCreateSubmission = allowedSet.has('create-submission');

  return (
    <div className="app-shell">
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`} aria-label="Primary Navigation">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <div className="brand-logo" aria-hidden="true">
              <Shield size={18} />
            </div>
            <div className="brand-title">
              <div>AegisDocs</div>
              <div style={{ fontSize: 10.5, fontWeight: 500, color: 'var(--color-secondary-text)' }}>
                Commercial Intake AI
              </div>
            </div>
          </div>
          <button
            className="icon-btn"
            style={{ width: 30, height: 30 }}
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </button>
        </div>

        <div className="sidebar-scroll">
          {!collapsed && (
            <div style={{ padding: '4px 6px 8px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--color-secondary-text)',
                  marginBottom: 6,
                }}
              >
                <Star size={12} color="var(--color-warning)" />
                <span>SAVED VIEWS</span>
              </div>
              <button
                className="nav-item"
                style={{ padding: '6px 10px', fontSize: 12.5 }}
                onClick={() => onNavigate('doc-processing')}
              >
                <ChevronRight size={13} />
                <span className="nav-text">SLA At-Risk Queue</span>
              </button>
            </div>
          )}

          {sections.map((section) => {
            const items = visibleItems.filter((i) => i.section === section);
            if (items.length === 0) return null;
            return (
              <div key={section}>
                <div className="nav-section-label">{section}</div>
                {items.map((item) => (
                  <button
                    key={item.id}
                    className={`nav-item ${activeNav === item.id ? 'active' : ''}`}
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileOpen(false);
                    }}
                    title={collapsed ? item.label : undefined}
                    aria-current={activeNav === item.id ? 'page' : undefined}
                  >
                    {item.icon}
                    <span className="nav-text">{item.label}</span>
                    {item.badge && item.badge > 0 ? <span className="nav-badge">{item.badge}</span> : null}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-btn"
              style={{ display: 'none' }}
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle menu"
            >
              <Menu size={17} />
            </button>

            <select
              className="select select-sm"
              style={{ width: 'auto', minWidth: 205, fontWeight: 600 }}
              value={workspaceOrg}
              onChange={(e) => setWorkspaceOrg(e.target.value)}
              aria-label="Organization and workspace selector"
            >
              <option>US Commercial Lines · East</option>
              <option>Global Specialty & Cyber</option>
              <option>Middle Market Property</option>
            </select>

            <button className="search-trigger" onClick={onOpenSearch} aria-label="Open global search">
              <Search size={15} />
              <span>Search submissions, OCR text...</span>
              <span className="kbd">Ctrl+K</span>
            </button>
          </div>

          <div className="topbar-right">
            {canCreateSubmission && (
              <button className="btn btn-primary btn-sm" onClick={() => onNavigate('create-submission')}>
                <FilePlus2 size={15} />
                <span>Create Submission</span>
              </button>
            )}

            <div style={{ position: 'relative' }}>
              <button
                className="icon-btn"
                onClick={() => setShowNotifs((s) => !s)}
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell size={16} />
              </button>
              {showNotifs && (
                <div
                  className="card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 44,
                    width: 310,
                    zIndex: 50,
                    boxShadow: 'var(--shadow-md)',
                    padding: 12,
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Recent Alerts</div>
                  <div style={{ display: 'grid', gap: 8, fontSize: 12.5 }}>
                    <div className="banner banner-warning" style={{ padding: 8 }}>
                      <span>SUB-2026-4812 SLA at risk (4h 15m left).</span>
                    </div>
                    <div className="banner banner-error" style={{ padding: 8 }}>
                      <span>BAT-2026-114: 2 encrypted PDFs failed validation.</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              className="icon-btn"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>

            <button
              className="icon-btn"
              onClick={onToggleRightPanel}
              aria-label="Toggle contextual assistant panel"
              title="Toggle Contextual Copilot"
            >
              {rightPanelOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
            </button>

            <button
              className="icon-btn"
              onClick={() => onNavigate('audit')}
              aria-label="Help and audit governance"
              title="Governance & Help"
            >
              <HelpCircle size={16} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <select
                className="select select-sm"
                style={{ width: 'auto', fontWeight: 600, borderColor: 'var(--color-primary)' }}
                value={role}
                onChange={(e) => onRoleChange(e.target.value as UserRole)}
                aria-label="Active User Role Switcher"
                title="Switch role to preview RBAC permissions"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    Role: {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        <div className="workspace-body">
          <main className="page-content">{children}</main>
          {rightPanelOpen ? contextPanel : null}
        </div>
      </div>
    </div>
  );
}
