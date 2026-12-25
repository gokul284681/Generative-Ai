import React from 'react';
import {
  Activity,
  Layers,
  FileSpreadsheet,
  CheckSquare,
  BookOpen,
  Compass,
  BarChart2,
  ShieldCheck,
  Server,
  Zap,
  ChevronRight,
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  pendingFlagsCount: number;
  submissionsCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  pendingFlagsCount,
  submissionsCount,
}) => {
  const navSections = [
    {
      title: 'Core Workflow',
      items: [
        {
          id: 'dashboard',
          label: 'Overview',
          icon: Activity,
          badge: null,
          description: 'Portfolio & system overview',
        },
        {
          id: 'submissions',
          label: 'Submissions',
          icon: Layers,
          badge: submissionsCount > 0 ? `${submissionsCount}` : null,
          badgeColor: 'badge-info',
          description: '8-stage workflow stepper',
        },
        {
          id: 'workspace',
          label: 'Loss Run Intelligence',
          icon: FileSpreadsheet,
          badge: null,
          description: 'Document review & claims',
        },
        {
          id: 'review',
          label: 'Review Queue',
          icon: CheckSquare,
          badge: pendingFlagsCount > 0 ? `${pendingFlagsCount}` : null,
          badgeColor: 'badge-blocking',
          description: 'Human-in-the-loop flags',
        },
      ],
    },
    {
      title: 'Intelligence & Placement',
      items: [
        {
          id: 'rag',
          label: 'Carrier Intelligence',
          icon: BookOpen,
          badge: '6 Guides',
          badgeColor: 'badge-neutral',
          description: 'Evidence-grounded RAG',
        },
        {
          id: 'placement',
          label: 'Placement Studio',
          icon: Compass,
          badge: 'Matcher',
          badgeColor: 'badge-success',
          description: 'Hard exclusions & ranking',
        },
      ],
    },
    {
      title: 'Assurance & Governance',
      items: [
        {
          id: 'evaluation',
          label: 'Evaluation Lab',
          icon: BarChart2,
          badge: 'Live',
          badgeColor: 'badge-info',
          description: 'Precision & RAG metrics',
        },
        {
          id: 'tokens',
          label: 'LLM Observability',
          icon: Zap,
          badge: 'Tokens',
          badgeColor: 'badge-info',
          description: 'Token metrics & cost audit',
        },
        {
          id: 'audit',
          label: 'Audit & Lineage',
          icon: ShieldCheck,
          badge: 'SHA-256',
          badgeColor: 'badge-neutral',
          description: 'Tamper-evident trail',
        },
        {
          id: 'health',
          label: 'System Health',
          icon: Server,
          badge: 'Ollama',
          badgeColor: 'badge-warning',
          description: 'Fallback & connectivity',
        },
      ],
    },
  ];

  return (
    <aside className="sidebar">
      {/* Brand Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-400 p-0.5 flex items-center justify-center shadow-md shadow-indigo-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[6px] flex items-center justify-center">
              <span className="text-xs font-black tracking-tight text-indigo-400">IQ</span>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight text-white">InsureIQ</span>
              <span className="text-[9px] uppercase font-bold px-1 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                SaaS
              </span>
            </div>
            <p className="text-[10px] text-slate-400">Agentic Underwriting OS</p>
          </div>
        </div>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {navSections.map((sec, idx) => (
          <div key={idx}>
            <div className="px-2.5 mb-1.5 text-[10px] uppercase font-bold tracking-wider text-slate-500 nav-section-title">
              {sec.title}
            </div>
            <nav className="space-y-0.5">
              {sec.items.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setCurrentTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-indigo-600/15 text-indigo-300 border border-indigo-500/30 shadow-sm'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-indigo-400' : 'text-slate-500'}`} />
                      <span className="truncate nav-label">{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`badge ${item.badgeColor || 'badge-neutral'} text-[9px] px-1.5 py-0.5 ml-2 shrink-0`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      {/* Sidebar Footer info */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/40 text-[10px] text-slate-500 flex items-center justify-between">
        <span>Zero-Cost Local Architecture</span>
        <span className="font-mono text-[9px] text-emerald-400">$0.00/mo</span>
      </div>
    </aside>
  );
};
