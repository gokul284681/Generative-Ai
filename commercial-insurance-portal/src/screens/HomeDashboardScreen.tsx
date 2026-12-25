import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Download,
  FilePlus2,
  Filter,
  Layers,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import { SLAChip, SubmissionStatusChip } from '../components/StatusChip';
import type { AIExceptionItem, NavId, Submission, UserRole } from '../types/portal';

interface HomeDashboardScreenProps {
  role: UserRole;
  submissions: Submission[];
  exceptions: AIExceptionItem[];
  onNavigate: (nav: NavId) => void;
  onSelectSubmission: (subId: string) => void;
  onToast: (msg: string) => void;
}

const ROLE_SUBTITLE: Record<UserRole, string> = {
  Customer: 'Track your commercial insurance submissions, document uploads, and open information requests.',
  Broker: 'Manage client submissions, upload supporting packets, and resolve missing-document requests.',
  'Intake Operations': 'Validate incoming submissions, resolve unreadable files, and route cases to processing.',
  'Document Processor': 'Verify AI classification & extraction evidence and clear low-confidence exceptions.',
  'QC Reviewer': 'Audit critical extracted fields, enforce completeness checklists, and approve for underwriting.',
  Underwriter: 'Review risk exposures, cross-document facts vs AI summaries, and issue underwriting recommendations.',
  'Underwriting Approver': 'Authorize high-limit submissions, review referrals, and enforce segregation of duties.',
  'Team Lead': 'Monitor queue health, SLA risks, and balance processor & underwriting workloads.',
  Administrator: 'Monitor automation pipelines, workflow health, and governance configuration.',
  Management: 'Track portfolio throughput, AI extraction acceptance rates, quality, and SLA adherence.',
};

export function HomeDashboardScreen({
  role,
  submissions,
  exceptions,
  onNavigate,
  onSelectSubmission,
  onToast,
}: HomeDashboardScreenProps) {
  const [lineFilter, setLineFilter] = useState<string>('All');
  const [dateRange, setDateRange] = useState<string>('Last 7 Days');

  const filteredSubs =
    lineFilter === 'All' ? submissions : submissions.filter((s) => s.businessLine === lineFilter);

  const atRiskCount = filteredSubs.filter((s) => s.slaStatus !== 'On Track').length;
  const pendingQcCount = filteredSubs.filter((s) => s.status === 'QC Review').length;
  const uwReviewCount = filteredSubs.filter((s) => s.status === 'Underwriting Review' || s.status === 'Referred').length;
  const openExceptions = exceptions.filter((e) => e.status !== 'Resolved').length;

  const kpis = [
    {
      label: role === 'Customer' ? 'My Active Submissions' : 'Active Submissions',
      value: String(filteredSubs.length),
      delta: '+14% vs prior period',
      icon: <Layers size={16} color="var(--color-primary)" />,
      target: 'submissions' as NavId,
    },
    {
      label: role === 'QC Reviewer' ? 'Pending QC Review' : 'Open AI Exceptions',
      value: String(role === 'QC Reviewer' ? pendingQcCount : openExceptions),
      delta: 'Evidence verification required',
      icon: <AlertTriangle size={16} color="var(--color-warning)" />,
      target: (role === 'QC Reviewer' ? 'qc' : 'ai-exceptions') as NavId,
    },
    {
      label: role === 'Underwriter' || role === 'Underwriting Approver' ? 'Underwriting & Referrals' : 'SLA At Risk / Breached',
      value: String(role === 'Underwriter' || role === 'Underwriting Approver' ? uwReviewCount : atRiskCount),
      delta: 'Priority escalation active',
      icon: <ShieldAlert size={16} color="var(--color-error)" />,
      target: (role === 'Underwriter' ? 'underwriting' : role === 'Underwriting Approver' ? 'approval' : 'work-queue') as NavId,
    },
    {
      label: 'AI Extraction Acceptance',
      value: '91.4%',
      delta: 'Avg handling: 4m 18s / doc',
      icon: <Sparkles size={16} color="var(--color-success)" />,
      target: 'analytics' as NavId,
    },
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Portal</span>
            <span>/</span>
            <span>{role} Dashboard</span>
          </div>
          <h1 className="page-title">Welcome back — {role} Workspace</h1>
          <p className="page-subtitle">{ROLE_SUBTITLE[role]}</p>
        </div>

        <div className="header-actions">
          <select
            className="select select-sm"
            style={{ width: 'auto' }}
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            aria-label="Date range filter"
          >
            <option>Today</option>
            <option>Last 7 Days</option>
            <option>Last 30 Days</option>
            <option>Q4 2026</option>
          </select>

          <select
            className="select select-sm"
            style={{ width: 'auto' }}
            value={lineFilter}
            onChange={(e) => setLineFilter(e.target.value)}
            aria-label="Business line filter"
          >
            <option value="All">All Business Lines</option>
            <option>Commercial Property</option>
            <option>General Liability</option>
            <option>Cyber Liability</option>
            <option>Workers Comp</option>
            <option>Commercial Auto</option>
          </select>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onToast(`Exported ${role} dashboard summary (${dateRange}) as CSV`)}
          >
            <Download size={14} />
            <span>Export View</span>
          </button>

          {(role === 'Customer' || role === 'Broker' || role === 'Intake Operations') && (
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('upload')}>
              <Upload size={14} />
              <span>Upload Documents</span>
            </button>
          )}
          {(role === 'Document Processor' || role === 'QC Reviewer') && (
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('doc-processing')}>
              <ArrowRight size={14} />
              <span>Resume Processing</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 1: Bento KPI Grid */}
      <section className="bento-grid-4" aria-label="Key Performance Indicators">
        {kpis.map((k) => (
          <button key={k.label} className="kpi-card" onClick={() => onNavigate(k.target)}>
            <div className="kpi-label">
              <span>{k.label}</span>
              {k.icon}
            </div>
            <div className="kpi-value">{k.value}</div>
            <div className="kpi-delta">
              <span>{k.delta}</span>
            </div>
          </button>
        ))}
      </section>

      {/* Row 2: Work Queue & Processing Status */}
      <section className="bento-grid-3">
        <div className="card bento-span-2">
          <div className="card-header">
            <div>
              <h2 className="card-title">Priority Submissions & Processing Queue</h2>
              <div style={{ fontSize: 12.5, color: 'var(--color-secondary-text)' }}>
                Click any submission to inspect extracted evidence and lifecycle history
              </div>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('submissions')}>
              <Filter size={13} />
              <span>View All ({filteredSubs.length})</span>
            </button>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Submission</th>
                  <th>Insured / Line</th>
                  <th>Docs</th>
                  <th>Status</th>
                  <th>SLA</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubs.slice(0, 5).map((sub) => (
                  <tr
                    key={sub.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      onSelectSubmission(sub.id);
                      onNavigate(role === 'Underwriter' ? 'underwriting' : role === 'QC Reviewer' ? 'qc' : 'doc-processing');
                    }}
                  >
                    <td>
                      <div className="font-mono" style={{ fontWeight: 600, fontSize: 12.5 }}>
                        {sub.id}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>{sub.priority} Priority</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{sub.insuredName}</div>
                      <div style={{ fontSize: 12, color: 'var(--color-secondary-text)' }}>
                        {sub.businessLine} · {sub.brokerOrg}
                      </div>
                    </td>
                    <td className="tabular-nums">{sub.documentCount}</td>
                    <td>
                      <SubmissionStatusChip status={sub.status} />
                    </td>
                    <td>
                      <SLAChip status={sub.slaStatus} due={sub.slaDue} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* AI Recommendations & Quick Actions */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bot size={17} color="var(--color-primary)" />
              <h2 className="card-title">AI Priority Recommendations</h2>
            </div>
          </div>

          <div className="banner banner-error">
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Revenue Conflict Detected</strong>
              <div style={{ marginTop: 2 }}>
                SUB-2026-4812 has a $1.6M variance between ACORD 125 and FY25 Financials.
              </div>
              <button
                className="btn btn-secondary btn-sm"
                style={{ marginTop: 8 }}
                onClick={() => {
                  onSelectSubmission('SUB-2026-4812');
                  onNavigate('doc-processing');
                }}
              >
                Inspect Evidence
              </button>
            </div>
          </div>

          <div className="banner banner-warning">
            <Clock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>2 Encrypted Files in BAT-2026-114</strong>
              <div style={{ marginTop: 2 }}>
                Loss run PDFs blocked before OCR. Send secure broker upload link.
              </div>
              <button className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={() => onNavigate('batch')}>
                Open Batch Drill-Down
              </button>
            </div>
          </div>

          <div className="banner banner-success">
            <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Auto-Classified Ready</strong>
              <div style={{ marginTop: 2 }}>
                SUB-2026-4815 achieved 96% avg extraction confidence across 6 documents.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Row 3: Lifecycle Throughput & Quick Launch */}
      <section className="bento-grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Pipeline Stage Distribution</h2>
            <span style={{ fontSize: 12, color: 'var(--color-secondary-text)' }}>{dateRange}</span>
          </div>
          <div style={{ display: 'grid', gap: 12 }}>
            {[
              { stage: 'AI Classification & OCR', pct: 86, count: '142 docs' },
              { stage: 'Processor Exception Review', pct: 64, count: '28 docs' },
              { stage: 'Quality Control Verification', pct: 74, count: '19 cases' },
              { stage: 'Underwriting & Approval', pct: 58, count: '14 cases' },
            ].map((row) => (
              <div key={row.stage}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                  <span style={{ fontWeight: 600 }}>{row.stage}</span>
                  <span className="tabular-nums" style={{ color: 'var(--color-secondary-text)' }}>
                    {row.count} · {row.pct}% SLA Met
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${row.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Core Operational Shortcuts</h2>
            <span style={{ fontSize: 12, color: 'var(--color-secondary-text)' }}>Fast-path workflows</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <button className="btn btn-secondary" onClick={() => onNavigate('doc-processing')}>
              <Sparkles size={15} color="var(--color-primary)" />
              <span>Document Workspace</span>
            </button>
            <button className="btn btn-secondary" onClick={() => onNavigate('batch')}>
              <Layers size={15} color="var(--color-info)" />
              <span>Batch Centre</span>
            </button>
            <button className="btn btn-secondary" onClick={() => onNavigate('qc')}>
              <CheckCircle2 size={15} color="var(--color-success)" />
              <span>QC Review</span>
            </button>
            <button className="btn btn-secondary" onClick={() => onNavigate('create-submission')}>
              <FilePlus2 size={15} color="var(--color-warning)" />
              <span>New Submission</span>
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
