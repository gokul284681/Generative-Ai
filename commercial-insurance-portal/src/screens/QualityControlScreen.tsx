import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  CornerUpLeft,
  FileSearch,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { ConfidenceChip, SLAChip, SubmissionStatusChip } from '../components/StatusChip';
import type { DocumentItem, NavId, Submission, SubmissionStatus } from '../types/portal';

interface QualityControlScreenProps {
  submissions: Submission[];
  documents: DocumentItem[];
  onUpdateSubmissionStatus: (subId: string, status: SubmissionStatus, reason: string) => void;
  onJumpToWorkspace: (subId: string, docId: string) => void;
  onNavigate: (nav: NavId) => void;
}

export function QualityControlScreen({
  submissions,
  documents,
  onUpdateSubmissionStatus,
  onJumpToWorkspace,
  onNavigate,
}: QualityControlScreenProps) {
  const qcQueue = submissions.filter(
    (s) => s.status === 'QC Review' || s.exceptionsCount > 0 || s.status === 'AI Processing'
  );
  const [selectedSubId, setSelectedSubId] = useState(qcQueue[0]?.id ?? submissions[0]?.id);
  const activeSub = submissions.find((s) => s.id === selectedSubId) ?? submissions[0];
  const subDocs = documents.filter((d) => d.submissionId === activeSub?.id);
  const allFields = subDocs.flatMap((d) => d.fields.map((f) => ({ ...f, docName: d.filename, docId: d.id })));

  const [checklist, setChecklist] = useState({
    namedInsuredVerified: true,
    limitsMatchSOV: true,
    lossRunsLegible: false,
    revenueVarianceResolved: false,
  });
  const [qcComment, setQcComment] = useState('');
  const [errorCategory, setErrorCategory] = useState('Cross-Document Variance');

  const checklistComplete = Object.values(checklist).every(Boolean);

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Processing & Review</span>
            <span>/</span>
            <span>Quality Control</span>
          </div>
          <h1 className="page-title">Quality Control Dashboard & Review</h1>
          <p className="page-subtitle">
            Verify critical extracted fields, enforce completeness checklists, and preserve original AI outputs in audit history.
          </p>
        </div>
        <div className="header-actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => activeSub && subDocs[0] && onJumpToWorkspace(activeSub.id, subDocs[0].id)}
          >
            <FileSearch size={14} />
            <span>Inspect Source PDF</span>
          </button>
        </div>
      </div>

      {/* QC KPIs */}
      <section className="bento-grid-4">
        <div className="kpi-card" style={{ cursor: 'default' }}>
          <div className="kpi-label">
            <span>Pending QC</span>
            <ClipboardCheck size={15} color="var(--color-primary)" />
          </div>
          <div className="kpi-value">{qcQueue.length}</div>
          <div className="kpi-delta">Assigned to QC Team</div>
        </div>
        <div className="kpi-card" style={{ cursor: 'default' }}>
          <div className="kpi-label">
            <span>Overdue / At Risk</span>
            <ShieldAlert size={15} color="var(--color-error)" />
          </div>
          <div className="kpi-value">{qcQueue.filter((s) => s.slaStatus !== 'On Track').length}</div>
          <div className="kpi-delta">Priority escalation active</div>
        </div>
        <div className="kpi-card" style={{ cursor: 'default' }}>
          <div className="kpi-label">
            <span>QC Pass Rate (7d)</span>
            <CheckCircle2 size={15} color="var(--color-success)" />
          </div>
          <div className="kpi-value">89.6%</div>
          <div className="kpi-delta">First-pass accuracy</div>
        </div>
        <div className="kpi-card" style={{ cursor: 'default' }}>
          <div className="kpi-label">
            <span>Returned for Correction</span>
            <CornerUpLeft size={15} color="var(--color-warning)" />
          </div>
          <div className="kpi-value">4</div>
          <div className="kpi-delta">Avg rework cycle: 18m</div>
        </div>
      </section>

      <div className="bento-grid-3">
        {/* Queue selector */}
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>QC Review Queue</h2>
          <div style={{ display: 'grid', gap: 8 }}>
            {qcQueue.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSubId(s.id)}
                style={{
                  textAlign: 'left',
                  padding: 12,
                  borderRadius: 'var(--radius-md)',
                  border: `1px solid ${s.id === activeSub?.id ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  background: s.id === activeSub?.id ? 'var(--color-primary-subtle)' : 'var(--color-app-bg)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong className="font-mono">{s.id}</strong>
                  <SubmissionStatusChip status={s.status} />
                </div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>{s.insuredName}</div>
                <div style={{ marginTop: 6 }}>
                  <SLAChip status={s.slaStatus} due={s.slaDue} />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Review Workspace */}
        {activeSub && (
          <div className="card bento-span-2" style={{ display: 'grid', gap: 16 }}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div>
                <h2 className="card-title">
                  QC Audit: <span className="font-mono">{activeSub.id}</span> — {activeSub.insuredName}
                </h2>
                <div style={{ fontSize: 12.5, color: 'var(--color-secondary-text)' }}>
                  Critical fields (*) require explicit verification; corrections emit an immutable audit event.
                </div>
              </div>
              <SubmissionStatusChip status={activeSub.status} />
            </div>

            {/* Completeness Checklist */}
            <div className="card card-compact" style={{ background: 'var(--color-app-bg)' }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Mandatory QC Completeness Checklist</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 13 }}>
                {[
                  ['namedInsuredVerified', 'Named Insured & FEIN verified against registry'],
                  ['limitsMatchSOV', 'Requested limits reconciled with SOV schedule'],
                  ['lossRunsLegible', '5-Year Loss Runs legible & valued within 90 days'],
                  ['revenueVarianceResolved', 'Cross-document financial variances resolved'],
                ].map(([key, label]) => (
                  <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checklist[key as keyof typeof checklist]}
                      onChange={(e) =>
                        setChecklist((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Critical Field Verification Table */}
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Critical Field</th>
                    <th>AI Original</th>
                    <th>Current Value</th>
                    <th>Confidence</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {allFields.slice(0, 6).map((f) => (
                    <tr key={f.id}>
                      <td>
                        <strong>{f.fieldName}</strong>
                        <div style={{ fontSize: 11, color: 'var(--color-secondary-text)' }}>
                          {f.docName} · p.{f.sourcePage}
                        </div>
                      </td>
                      <td className="font-mono" style={{ fontSize: 12 }}>
                        {f.aiOriginalValue}
                      </td>
                      <td style={{ fontWeight: 600 }}>{f.value}</td>
                      <td>
                        <ConfidenceChip score={f.confidence} verified={f.reviewStatus === 'Accepted'} />
                      </td>
                      <td>
                        <span
                          className={`chip ${
                            f.reviewStatus === 'Accepted' || f.reviewStatus === 'Corrected'
                              ? 'chip-success'
                              : f.reviewStatus === 'Exception'
                              ? 'chip-error'
                              : 'chip-warning'
                          }`}
                        >
                          {f.reviewStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* QC Decision Controls */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
              <div>
                <label className="field-label">Error Categorization</label>
                <select className="select" value={errorCategory} onChange={(e) => setErrorCategory(e.target.value)}>
                  <option>Cross-Document Variance</option>
                  <option>Handwriting / Low OCR Contrast</option>
                  <option>Missing Mandatory Attachment</option>
                  <option>Wrong Classification</option>
                  <option>No Defect Found</option>
                </select>
              </div>
              <div>
                <label className="field-label">QC Reviewer Justification / Audit Comment</label>
                <input
                  className="input"
                  placeholder="Document evidence verification or reason for return..."
                  value={qcComment}
                  onChange={(e) => setQcComment(e.target.value)}
                />
              </div>
            </div>

            {!checklistComplete && (
              <div className="banner banner-warning">
                <AlertTriangle size={16} />
                <span>
                  Complete all 4 mandatory checklist items before accepting to Underwriting, or return/request missing documents.
                </span>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  onUpdateSubmissionStatus(
                    activeSub.id,
                    'Pending Information',
                    qcComment || 'QC requested missing 5-year loss runs'
                  );
                  onNavigate('communication');
                }}
              >
                Request Missing Doc
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  onUpdateSubmissionStatus(
                    activeSub.id,
                    'AI Processing',
                    `QC returned to processor (${errorCategory}): ${qcComment || 'Reprocess low-conf fields'}`
                  )
                }
              >
                <RefreshCw size={13} />
                <span>Return / Reprocess</span>
              </button>
              <button
                className="btn btn-primary btn-sm"
                disabled={!checklistComplete}
                onClick={() =>
                  onUpdateSubmissionStatus(
                    activeSub.id,
                    'Underwriting Review',
                    qcComment || 'QC completeness verified & approved for underwriting'
                  )
                }
              >
                <CheckCircle2 size={13} />
                <span>Accept & Route to Underwriting</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
