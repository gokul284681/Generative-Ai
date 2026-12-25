import { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Calculator,
  CheckCircle2,
  FileText,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { SLAChip, SubmissionStatusChip } from '../components/StatusChip';
import type { DocumentItem, NavId, Submission, SubmissionStatus, UserRole } from '../types/portal';

/* ==========================================================================
   Screen 09 — Underwriting Review Workspace
   ========================================================================== */
export function UnderwritingScreen({
  submission,
  documents,
  onUpdateStatus,
  onNavigate,
  onJumpToDoc,
}: {
  submission: Submission;
  documents: DocumentItem[];
  onUpdateStatus: (subId: string, status: SubmissionStatus, reason: string) => void;
  onNavigate: (nav: NavId) => void;
  onJumpToDoc: (docId: string) => void;
}) {
  const subDocs = documents.filter((d) => d.submissionId === submission.id);
  const [conditions, setConditions] = useState('Subject to receipt of valued 5-year carrier loss runs prior to binding.');
  const [uwNotes, setUwNotes] = useState(
    'Sprinklered Masonry Non-Combustible protection class 03 is favorable. Need clarity on FY25 revenue jump from $12.5M to $14.1M.'
  );

  const revenueRatio = ((submission.requestedLimit / Math.max(submission.annualRevenue, 1)) * 100).toFixed(1);

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Processing & Review</span>
            <span>/</span>
            <span className="font-mono">{submission.id}</span>
            <span>/</span>
            <span>Underwriting Review</span>
          </div>
          <h1 className="page-title">Underwriting Review Workspace</h1>
          <p className="page-subtitle">
            {submission.insuredName} · {submission.businessLine} · Distinguishes Verified Facts, Derived Calculations & AI Recommendations
          </p>
        </div>
        <div className="header-actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              onUpdateStatus(submission.id, 'Pending Information', 'Underwriter requested additional loss history & financial reconciliation');
              onNavigate('communication');
            }}
          >
            Request Information
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onUpdateStatus(submission.id, 'Referred', 'Referred to Senior Underwriter / Approval Committee')}
          >
            Refer to Senior UW
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => onUpdateStatus(submission.id, 'Referred', `Recommended Approval with conditions: ${conditions}`)}
          >
            <CheckCircle2 size={14} />
            <span>Recommend Approval</span>
          </button>
        </div>
      </div>

      <div className="doc-workspace" style={{ gridTemplateColumns: '24% 46% 30%', minHeight: 620 }}>
        {/* Left: Overview, Docs, Policy History */}
        <section className="doc-panel">
          <div className="doc-panel-header">
            <strong style={{ fontSize: 13 }}>Submission Overview</strong>
            <SubmissionStatusChip status={submission.status} />
          </div>
          <div className="doc-panel-body" style={{ display: 'grid', gap: 12 }}>
            <div className="card card-compact" style={{ background: 'var(--color-app-bg)' }}>
              <div style={{ fontWeight: 700 }}>{submission.insuredName}</div>
              <div style={{ fontSize: 12, color: 'var(--color-secondary-text)' }}>
                Reg: <span className="font-mono">{submission.regNo}</span>
              </div>
              <div style={{ fontSize: 12, marginTop: 4 }}>Broker: {submission.brokerOrg}</div>
            </div>

            <div>
              <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 6 }}>
                Linked Documents ({subDocs.length})
              </div>
              <div style={{ display: 'grid', gap: 6 }}>
                {subDocs.map((d) => (
                  <button
                    key={d.id}
                    className="btn btn-secondary btn-sm"
                    style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                    onClick={() => onJumpToDoc(d.id)}
                  >
                    <FileText size={13} color="var(--color-primary)" />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.filename}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="card card-compact">
              <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 4 }}>Prior Policy History</div>
              <div style={{ fontSize: 12, color: 'var(--color-secondary-text)' }}>
                2024–2025: Expiring TIV $13.2M · 0 paid property claims · Clean engineering inspection.
              </div>
            </div>
          </div>
        </section>

        {/* Centre: Risk, Exposure, Claims, Financials */}
        <section className="doc-panel">
          <div className="doc-panel-header">
            <strong style={{ fontSize: 13 }}>Risk & Exposure Assessment</strong>
            <SLAChip status={submission.slaStatus} due={submission.slaDue} />
          </div>
          <div className="doc-panel-body" style={{ display: 'grid', gap: 14 }}>
            {/* Extracted Facts */}
            <div className="card card-compact">
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-info)', marginBottom: 6 }}>
                VERIFIED EXTRACTED FACTS (CITED TO DOCUMENTS)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13 }}>
                <div>
                  <span style={{ color: 'var(--color-secondary-text)' }}>Requested Limit:</span>{' '}
                  <strong className="tabular-nums">${submission.requestedLimit.toLocaleString()}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-secondary-text)' }}>ACORD Revenue:</span>{' '}
                  <strong className="tabular-nums">${submission.annualRevenue.toLocaleString()}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-secondary-text)' }}>Construction:</span>{' '}
                  <strong>Masonry Non-Combustible</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-secondary-text)' }}>Protection:</span>{' '}
                  <strong>100% NFPA-13 Sprinklered</strong>
                </div>
              </div>
            </div>

            {/* Derived Calculations */}
            <div className="card card-compact" style={{ borderLeft: '3px solid var(--color-primary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: 'var(--color-primary)', marginBottom: 6 }}>
                <Calculator size={13} />
                <span>DERIVED UNDERWRITING CALCULATIONS</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13 }}>
                <div>
                  <span style={{ color: 'var(--color-secondary-text)' }}>Limit-to-Revenue Ratio:</span>{' '}
                  <strong className="tabular-nums">{revenueRatio}%</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-secondary-text)' }}>Authority Tier Required:</span>{' '}
                  <strong>{submission.requestedLimit > 10_000_000 ? 'Tier 3 Executive (> $10M)' : 'Tier 2 Senior'}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-secondary-text)' }}>Financial Variance:</span>{' '}
                  <strong style={{ color: 'var(--color-error)' }}>+$1,600,000 (+12.8%)</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--color-secondary-text)' }}>Indicative Rate / $100 TIV:</span>{' '}
                  <strong className="tabular-nums">$0.285</strong>
                </div>
              </div>
            </div>

            {/* Underwriter Conditions & Notes */}
            <div>
              <label className="field-label">Policy Conditions / Subjectivities</label>
              <textarea
                className="textarea"
                rows={2}
                value={conditions}
                onChange={(e) => setConditions(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">Underwriter Assessment Notes</label>
              <textarea className="textarea" rows={3} value={uwNotes} onChange={(e) => setUwNotes(e.target.value)} />
            </div>
          </div>
        </section>

        {/* Right: AI Summary & Risk Indicators (Advisory Only) */}
        <section className="doc-panel">
          <div className="doc-panel-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Bot size={15} color="var(--color-primary)" />
              <strong style={{ fontSize: 13 }}>AI Risk Summary (Advisory)</strong>
            </div>
          </div>
          <div className="doc-panel-body" style={{ display: 'grid', gap: 12 }}>
            <div className="banner banner-info" style={{ fontSize: 12 }}>
              <span>
                <strong>Human Decision Guardrail:</strong> AI summaries are advisory only and never represent a final underwriting decision.
              </span>
            </div>

            <div className="card card-compact">
              <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 4 }}>Risk Indicators</div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, display: 'grid', gap: 6 }}>
                <li>
                  <strong>Positive:</strong> 100% Wet-pipe sprinkler coverage verified in SOV (DOC-9002 p.2).
                </li>
                <li>
                  <strong style={{ color: 'var(--color-warning)' }}>Open Gap:</strong> 5-Year Loss Runs not legible on ACORD 125 p.3.
                </li>
                <li>
                  <strong style={{ color: 'var(--color-error)' }}>Conflict:</strong> $12.5M vs $14.1M revenue mismatch across DOC-9001 & DOC-9003.
                </li>
              </ul>
            </div>

            <div className="card card-compact">
              <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 4 }}>AI Recommendation</div>
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--color-secondary-text)' }}>
                Recommend <strong>Conditional Referral</strong> pending receipt of clean 5-year carrier loss runs and CFO revenue attestation.
              </p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

/* ==========================================================================
   Screen 10 — Approval Centre (Authority Limits + Segregation of Duties)
   ========================================================================== */
export function ApprovalCentreScreen({
  role,
  submissions,
  onUpdateStatus,
}: {
  role: UserRole;
  submissions: Submission[];
  onUpdateStatus: (subId: string, status: SubmissionStatus, reason: string) => void;
}) {
  const candidates = submissions.filter(
    (s) => s.status === 'Referred' || s.status === 'Underwriting Review' || s.status === 'QC Review'
  );
  const [selectedId, setSelectedId] = useState(candidates[0]?.id ?? submissions[0]?.id);
  const activeSub = submissions.find((s) => s.id === selectedId) ?? submissions[0];
  const [confirmDecision, setConfirmDecision] = useState<'Approved' | 'Declined' | 'Referred' | null>(null);
  const [decisionReason, setDecisionReason] = useState('');

  const userAuthorityLimit = role === 'Underwriting Approver' || role === 'Administrator' ? 25_000_000 : 10_000_000;
  const exceedsAuthority = activeSub ? activeSub.requestedLimit > userAuthorityLimit : false;
  const segregationConflict = role === 'Document Processor'; // Processor cannot self-approve

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Processing & Review</span>
            <span>/</span>
            <span>Approval Centre</span>
          </div>
          <h1 className="page-title">Underwriting Approval Centre</h1>
          <p className="page-subtitle">
            Authority-limit enforcement, segregation of duties, and explicit confirmation for binding decisions.
          </p>
        </div>
        <div className="header-actions">
          <span className="chip chip-info tabular-nums">
            <ShieldCheck size={13} />
            <span>Your Authority Limit: ${(userAuthorityLimit / 1_000_000).toFixed(0)}M</span>
          </span>
        </div>
      </div>

      <div className="bento-grid-3">
        <div className="card bento-span-2">
          <h2 className="card-title" style={{ marginBottom: 12 }}>Pending Authorization Decisions</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Submission</th>
                  <th>Insured / Line</th>
                  <th>Requested Limit</th>
                  <th>Underwriter</th>
                  <th>Approval Level</th>
                  <th>SLA</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((s) => (
                  <tr
                    key={s.id}
                    className={s.id === activeSub?.id ? 'selected-row' : ''}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelectedId(s.id)}
                  >
                    <td className="font-mono" style={{ fontWeight: 600 }}>{s.id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.insuredName}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>{s.businessLine}</div>
                    </td>
                    <td className="tabular-nums" style={{ fontWeight: 600 }}>
                      ${(s.requestedLimit / 1_000_000).toFixed(1)}M
                    </td>
                    <td>{s.assignedUnderwriter}</td>
                    <td>{s.requestedLimit > 10_000_000 ? 'Tier 3 Executive' : 'Tier 2 Senior'}</td>
                    <td>
                      <SLAChip status={s.slaStatus} due={s.slaDue} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {activeSub && (
          <div className="card" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
            <h2 className="card-title">Authorization Detail</h2>
            <div className="card card-compact" style={{ background: 'var(--color-app-bg)' }}>
              <div className="font-mono" style={{ fontWeight: 700 }}>{activeSub.id}</div>
              <div style={{ fontWeight: 600 }}>{activeSub.insuredName}</div>
              <div style={{ fontSize: 12.5, marginTop: 4 }}>
                Limit: <strong className="tabular-nums">${activeSub.requestedLimit.toLocaleString()}</strong>
              </div>
              <div style={{ marginTop: 6 }}>
                <SubmissionStatusChip status={activeSub.status} />
              </div>
            </div>

            {segregationConflict && (
              <div className="banner banner-error">
                <Lock size={16} />
                <span>Segregation of duties: Document Processors cannot approve submissions.</span>
              </div>
            )}

            {exceedsAuthority && (
              <div className="banner banner-warning">
                <AlertTriangle size={16} />
                <span>Requested limit exceeds your role authority. Escalation to Executive Approver required.</span>
              </div>
            )}

            <div style={{ display: 'grid', gap: 8 }}>
              <button
                className="btn btn-primary"
                disabled={segregationConflict || exceedsAuthority}
                onClick={() => setConfirmDecision('Approved')}
              >
                <CheckCircle2 size={15} />
                <span>Approve Submission</span>
              </button>
              <button
                className="btn btn-secondary"
                disabled={segregationConflict}
                onClick={() => setConfirmDecision('Referred')}
              >
                Refer / Escalate Level
              </button>
              <button
                className="btn btn-destructive"
                disabled={segregationConflict}
                onClick={() => setConfirmDecision('Declined')}
              >
                <XCircle size={15} />
                <span>Decline Submission</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {confirmDecision && activeSub && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm Authorization Decision">
          <div className="modal-card">
            <div style={{ padding: 18, borderBottom: '1px solid var(--color-border)', fontWeight: 700 }}>
              Confirm High-Impact Decision: {confirmDecision}
            </div>
            <div style={{ padding: 18, display: 'grid', gap: 12 }}>
              <div className="banner banner-warning">
                <span>
                  You are recording an auditable <strong>{confirmDecision}</strong> decision for{' '}
                  <strong className="font-mono">{activeSub.id}</strong> ({activeSub.insuredName}).
                </span>
              </div>
              <div>
                <label className="field-label">Decision Rationale & Conditions *</label>
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder="Enter mandatory approval/decline justification..."
                  value={decisionReason}
                  onChange={(e) => setDecisionReason(e.target.value)}
                />
              </div>
            </div>
            <div
              style={{
                padding: 14,
                borderTop: '1px solid var(--color-border)',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
              }}
            >
              <button className="btn btn-secondary btn-sm" onClick={() => setConfirmDecision(null)}>
                Cancel
              </button>
              <button
                className={confirmDecision === 'Declined' ? 'btn btn-destructive btn-sm' : 'btn btn-primary btn-sm'}
                disabled={!decisionReason.trim()}
                onClick={() => {
                  onUpdateStatus(activeSub.id, confirmDecision, decisionReason.trim());
                  setConfirmDecision(null);
                  setDecisionReason('');
                }}
              >
                Confirm {confirmDecision}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
