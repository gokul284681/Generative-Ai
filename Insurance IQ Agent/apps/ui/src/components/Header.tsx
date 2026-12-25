import React from 'react';
import { Users, Shield, Cpu, Database, CheckCircle2 } from 'lucide-react';
import { UserPersona } from '../types';

interface HeaderProps {
  currentTab: string;
  currentUser: UserPersona;
  onSwitchUser: (persona: UserPersona) => void;
  allPersonas: UserPersona[];
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  currentUser,
  onSwitchUser,
  allPersonas,
}) => {
  const getBreadcrumbTitle = () => {
    switch (currentTab) {
      case 'dashboard':
        return { section: 'Portfolio', title: 'Executive Overview' };
      case 'submissions':
        return { section: 'Submissions', title: '8-Stage Submission Workspace' };
      case 'workspace':
        return { section: 'Document Ingestion', title: 'Loss Run Intelligence' };
      case 'review':
        return { section: 'Human-in-the-Loop', title: 'Flag Resolution & Review Queue' };
      case 'summary':
        return { section: 'Underwriting Narrative', title: 'Renewal Talking Points' };
      case 'rag':
        return { section: 'Underwriting Knowledge', title: 'Carrier Intelligence & Appetite RAG' };
      case 'placement':
        return { section: 'Risk Placement', title: 'Placement Studio & Rules Engine' };
      case 'evaluation':
        return { section: 'Assurance & QA', title: 'Evaluation Lab & KPI Benchmarks' };
      case 'audit':
        return { section: 'Governance', title: 'Audit Lineage & SHA-256 Provenance' };
      case 'health':
        return { section: 'Infrastructure', title: 'System Health & Operational Diagnostics' };
      default:
        return { section: 'InsureIQ', title: 'Decision Support' };
    }
  };

  const breadcrumb = getBreadcrumbTitle();

  return (
    <header className="h-14 border-b border-slate-800 bg-slate-900/70 backdrop-blur-md px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
      {/* Breadcrumb / Page Title */}
      <div className="flex items-center gap-2 text-xs">
        <span className="text-slate-500 font-medium">{breadcrumb.section}</span>
        <span className="text-slate-600">/</span>
        <span className="text-slate-200 font-semibold">{breadcrumb.title}</span>
      </div>

      {/* System Status Indicators & Persona Controls */}
      <div className="flex items-center gap-3">
        {/* Architecture Badges */}
        <div className="hidden md:flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-950/40 border border-emerald-800/50 text-[11px] text-emerald-300">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span className="font-medium">Backend Live</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-950/40 border border-indigo-800/50 text-[11px] text-indigo-300">
            <Cpu className="w-3 h-3 text-indigo-400" />
            <span className="font-medium">AI: Ollama Fallback</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800/50 border border-slate-700/50 text-[11px] text-slate-300">
            <Database className="w-3 h-3 text-slate-400" />
            <span className="font-mono text-[10px]">SQLite / PG</span>
          </div>
        </div>

        {/* Tenant Indicator */}
        <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded bg-slate-800/60 border border-slate-700/60 text-[11px] text-slate-300">
          <Shield className="w-3 h-3 text-indigo-400" />
          <span className="font-medium">
            {currentUser.tenant_id === 'tenant-1' ? 'Apex Risk Advisors' : 'Summit Brokerage'}
          </span>
        </div>

        {/* Persona Switcher Dropdown */}
        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs shadow-inner">
          <Users className="w-3.5 h-3.5 text-indigo-400" />
          <select
            value={currentUser.email}
            onChange={(e) => {
              const found = allPersonas.find((p) => p.email === e.target.value);
              if (found) onSwitchUser(found);
            }}
            className="bg-transparent border-none text-slate-200 focus:outline-none text-xs cursor-pointer font-medium"
            title="Switch Persona"
          >
            {allPersonas.map((p) => (
              <option key={p.email} value={p.email} className="bg-slate-900 text-slate-200">
                {p.name} ({p.role.replace('_', ' ')})
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
};
