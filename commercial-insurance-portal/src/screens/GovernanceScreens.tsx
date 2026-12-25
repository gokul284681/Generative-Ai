import React, { useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Download,
  Info,
  Lock,
  MessageSquare,
  Search,
  Send,
  Settings,
  Shield,
} from 'lucide-react';
import type {
  AuditEvent,
  CommunicationMessage,
  DocumentItem,
  Submission,
  UserRole,
} from '../types/portal';

/* ==========================================================================
   Screen 13 — Document Repository
   ========================================================================== */
export function RepositoryScreen({
  role,
  documents,
  onOpenDocument,
  onToast,
}: {
  role: UserRole;
  documents: DocumentItem[];
  onOpenDocument: (subId: string, docId: string) => void;
  onToast: (msg: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const docTypes = Array.from(new Set(documents.map((d) => d.docType)));
  const filtered = documents.filter((d) => {
    const q = query.toLowerCase();
    const matchQ =
      !q ||
      d.filename.toLowerCase().includes(q) ||
      d.submissionId.toLowerCase().includes(q) ||
      d.ocrTextLines.some((l) => l.text.toLowerCase().includes(q));
    const matchType = typeFilter === 'All' || d.docType === typeFilter;
    return matchQ && matchType;
  });

  const canDownload = role !== 'Document Processor';

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Governance & Admin</span>
            <span>/</span>
            <span>Document Repository</span>
          </div>
          <h1 className="page-title">Governed Document Repository</h1>
          <p className="page-subtitle">
            Full-text OCR search, version history, retention classification, legal hold, and permission-gated downloads.
          </p>
        </div>
      </div>

      <div className="card card-compact" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--color-secondary-text)' }} />
          <input
            className="input input-sm"
            style={{ paddingLeft: 32 }}
            placeholder="Full-text OCR & metadata search..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="select select-sm"
          style={{ width: 'auto' }}
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="All">All Document Types</option>
          {docTypes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Document ID / Filename</th>
              <th>Submission</th>
              <th>Type</th>
              <th>Version</th>
              <th>Retention / Hold</th>
              <th>Uploaded</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((d) => (
              <tr key={d.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{d.filename}</div>
                  <div className="font-mono" style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>
                    {d.id} · {d.source}
                  </div>
                </td>
                <td className="font-mono">{d.submissionId}</td>
                <td>{d.docType}</td>
                <td className="font-mono">{d.version}</td>
                <td>
                  <div>{d.retentionCategory}</div>
                  {d.legalHold && (
                    <span className="chip chip-error" style={{ marginTop: 4 }}>
                      <Lock size={11} />
                      <span>Legal Hold</span>
                    </span>
                  )}
                </td>
                <td>
                  <div>{d.uploadedAt}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>{d.uploadedBy}</div>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => onOpenDocument(d.submissionId, d.id)}
                    >
                      <Archive size={13} />
                      <span>View</span>
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      disabled={!canDownload}
                      onClick={() => onToast(`Audit-logged repository download: ${d.filename}`)}
                    >
                      <Download size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ==========================================================================
   Screen 14 — Communication Centre
   ========================================================================== */
export function CommunicationScreen({
  role,
  submissions,
  messages,
  onAddMessage,
}: {
  role: UserRole;
  submissions: Submission[];
  messages: CommunicationMessage[];
  onAddMessage: (msg: Omit<CommunicationMessage, 'id' | 'timestamp'>) => void;
}) {
  const isExternal = role === 'Customer' || role === 'Broker';
  const [subId, setSubId] = useState(submissions[0]?.id ?? 'SUB-2026-4812');
  const [visibility, setVisibility] = useState<'Customer-Visible' | 'Internal-Only'>(
    isExternal ? 'Customer-Visible' : 'Customer-Visible'
  );
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [requestedDoc, setRequestedDoc] = useState('');

  const visibleMessages = messages.filter(
    (m) => !isExternal || m.visibility === 'Customer-Visible'
  );

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) return;
    onAddMessage({
      submissionId: subId,
      visibility: isExternal ? 'Customer-Visible' : visibility,
      author: `Current User (${role})`,
      authorRole: role,
      subject: subject.trim(),
      body: body.trim(),
      requestedDocs: requestedDoc.trim() ? [requestedDoc.trim()] : undefined,
      status: requestedDoc.trim() ? 'Awaiting Response' : 'Logged',
    });
    setSubject('');
    setBody('');
    setRequestedDoc('');
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Governance & Admin</span>
            <span>/</span>
            <span>Communication Centre</span>
          </div>
          <h1 className="page-title">Communication & Missing Information Centre</h1>
          <p className="page-subtitle">
            Strict separation between Customer-Visible requests and Internal-Only underwriting notes.
          </p>
        </div>
      </div>

      <div className="bento-grid-3">
        <div className="card bento-span-2" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <h2 className="card-title">Communication History ({visibleMessages.length})</h2>
          {visibleMessages.map((m) => (
            <div
              key={m.id}
              className="card card-compact"
              style={{
                borderLeft: `4px solid ${
                  m.visibility === 'Internal-Only' ? 'var(--color-warning)' : 'var(--color-info)'
                }`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="font-mono" style={{ fontWeight: 700 }}>{m.submissionId}</span>
                  <span className={`chip ${m.visibility === 'Internal-Only' ? 'chip-warning' : 'chip-info'}`}>
                    {m.visibility === 'Internal-Only' ? <Lock size={11} /> : <MessageSquare size={11} />}
                    <span>{m.visibility}</span>
                  </span>
                </div>
                <span style={{ fontSize: 12, color: 'var(--color-secondary-text)' }}>{m.timestamp}</span>
              </div>
              <div style={{ fontWeight: 700, marginTop: 6 }}>{m.subject}</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>{m.body}</div>
              {m.requestedDocs && m.requestedDocs.length > 0 && (
                <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {m.requestedDocs.map((doc) => (
                    <span key={doc} className="chip chip-neutral">
                      Requested: {doc}
                    </span>
                  ))}
                </div>
              )}
              <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)', marginTop: 6 }}>
                Sent by {m.author} ({m.authorRole}) · {m.status}
              </div>
            </div>
          ))}
        </div>

        <form className="card" onSubmit={handleSend} style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <h2 className="card-title">Send Message / Document Request</h2>
          <div>
            <label className="field-label">Submission</label>
            <select className="select select-sm" value={subId} onChange={(e) => setSubId(e.target.value)}>
              {submissions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} — {s.insuredName}
                </option>
              ))}
            </select>
          </div>
          {!isExternal && (
            <div>
              <label className="field-label">Channel Visibility</label>
              <select
                className="select select-sm"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as 'Customer-Visible' | 'Internal-Only')}
              >
                <option value="Customer-Visible">Customer-Visible (External Broker/Insured)</option>
                <option value="Internal-Only">Internal-Only (Hidden from Customer/Broker)</option>
              </select>
            </div>
          )}
          <div>
            <label className="field-label">Subject *</label>
            <input
              className="input input-sm"
              placeholder="e.g., Missing 5-Year Loss Runs"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label">Secure Document Request (Optional)</label>
            <input
              className="input input-sm"
              placeholder="e.g., Signed ACORD 125 Page 4"
              value={requestedDoc}
              onChange={(e) => setRequestedDoc(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label">Message *</label>
            <textarea
              className="textarea"
              rows={4}
              placeholder="Write clear instructions..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>
          <button className="btn btn-primary btn-sm" type="submit">
            <Send size={13} />
            <span>Send Communication</span>
          </button>
        </form>
      </div>
    </>
  );
}

/* ==========================================================================
   Screen 15 — Analytics & Management Dashboard
   ========================================================================== */
export function AnalyticsScreen({ onToast }: { onToast: (msg: string) => void }) {
  const [group, setGroup] = useState<'Volume' | 'Efficiency' | 'AI Performance' | 'Quality' | 'SLA'>('AI Performance');

  const definitions: Record<string, string> = {
    Volume: 'Counts unique submissions & ingested documents per calendar UTC day across Portal, SFTP, and Email channels.',
    Efficiency: 'Measures median active human handling time (excluding automated queue wait) from assignment to decision.',
    'AI Performance': 'Human Acceptance Rate = fields accepted without value modification / total reviewed fields (min 30d window).',
    Quality: 'QC Pass Rate = submissions passing QC checklist without return or critical field error.',
    SLA: 'On-Time Completion = submissions reaching target stage within business-line SLA timer.',
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Governance & Admin</span>
            <span>/</span>
            <span>Analytics & Management</span>
          </div>
          <h1 className="page-title">Analytics & Operational Performance</h1>
          <p className="page-subtitle">
            Consistent metric definitions across Volume, Efficiency, AI Accuracy, Quality, and SLA Adherence.
          </p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary btn-sm" onClick={() => onToast('Exported Q4 Analytics Report (PDF/CSV)')}>
            <Download size={14} />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      <div className="tabs">
        {(['Volume', 'Efficiency', 'AI Performance', 'Quality', 'SLA'] as const).map((g) => (
          <button key={g} className={`tab-btn ${group === g ? 'active' : ''}`} onClick={() => setGroup(g)}>
            {g}
          </button>
        ))}
      </div>

      <div className="banner banner-info">
        <Info size={16} />
        <span>
          <strong>Documented Definition ({group}):</strong> {definitions[group]}
        </span>
      </div>

      <section className="bento-grid-4">
        <div className="kpi-card" style={{ cursor: 'default' }}>
          <div className="kpi-label">Submissions (30d)</div>
          <div className="kpi-value">1,284</div>
          <div className="kpi-delta">64% Individual · 36% Batch</div>
        </div>
        <div className="kpi-card" style={{ cursor: 'default' }}>
          <div className="kpi-label">Classification Accuracy</div>
          <div className="kpi-value">96.8%</div>
          <div className="kpi-delta">Across 18,420 documents</div>
        </div>
        <div className="kpi-card" style={{ cursor: 'default' }}>
          <div className="kpi-label">Field Extraction Acceptance</div>
          <div className="kpi-value">91.4%</div>
          <div className="kpi-delta">Correction rate: 8.6%</div>
        </div>
        <div className="kpi-card" style={{ cursor: 'default' }}>
          <div className="kpi-label">SLA On-Time Completion</div>
          <div className="kpi-value">93.2%</div>
          <div className="kpi-delta">Avg queue age: 3.4 hrs</div>
        </div>
      </section>

      <div className="bento-grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Volume & AI Straight-Through by Business Line</h2>
          </div>
          <div style={{ display: 'grid', gap: 12 }}>
            {[
              { line: 'Commercial Property', vol: 420, aiPct: 88 },
              { line: 'General Liability', vol: 340, aiPct: 92 },
              { line: 'Workers Comp', vol: 265, aiPct: 95 },
              { line: 'Commercial Auto', vol: 155, aiPct: 90 },
              { line: 'Cyber Liability', vol: 104, aiPct: 84 },
            ].map((r) => (
              <div key={r.line}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <strong>{r.line}</strong>
                  <span className="tabular-nums">
                    {r.vol} submissions · {r.aiPct}% AI extraction acceptance
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${r.aiPct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">SLA Adherence Heatmap (Mon–Fri × Processing Stage)</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '130px repeat(5, 1fr)', gap: 6, fontSize: 12 }}>
            <div />
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d) => (
              <div key={d} style={{ textAlign: 'center', fontWeight: 700, color: 'var(--color-secondary-text)' }}>
                {d}
              </div>
            ))}
            {[
              { label: 'Intake', vals: [98, 99, 96, 97, 99] },
              { label: 'AI Extract', vals: [94, 95, 91, 93, 96] },
              { label: 'QC Review', vals: [88, 91, 84, 89, 92] },
              { label: 'Underwriting', vals: [90, 87, 85, 91, 93] },
            ].map((row) => (
              <React.Fragment key={row.label}>
                <div style={{ fontWeight: 600, alignSelf: 'center' }}>{row.label}</div>
                {row.vals.map((v, idx) => (
                  <div
                    key={idx}
                    className="tabular-nums"
                    style={{
                      padding: '8px 4px',
                      textAlign: 'center',
                      borderRadius: 6,
                      fontWeight: 700,
                      background: v >= 92 ? 'var(--color-success-bg)' : v >= 87 ? 'var(--color-info-bg)' : 'var(--color-warning-bg)',
                      color: v >= 92 ? 'var(--color-success)' : v >= 87 ? 'var(--color-info)' : 'var(--color-warning)',
                    }}
                  >
                    {v}%
                  </div>
                ))}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/* ==========================================================================
   Screen 16 — Audit Trail
   ========================================================================== */
export function AuditTrailScreen({
  events,
  onToast,
}: {
  events: AuditEvent[];
  onToast: (msg: string) => void;
}) {
  const [filter, setFilter] = useState('');
  const filtered = events.filter(
    (e) =>
      !filter.trim() ||
      e.entity.toLowerCase().includes(filter.toLowerCase()) ||
      e.actor.toLowerCase().includes(filter.toLowerCase()) ||
      e.event.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Governance & Admin</span>
            <span>/</span>
            <span>Audit Trail</span>
          </div>
          <h1 className="page-title">Immutable Audit Trail</h1>
          <p className="page-subtitle">
            Tamper-evident record of every document view, AI extraction, human correction, workflow change, and approval.
          </p>
        </div>
        <div className="header-actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onToast(`Exported ${filtered.length} signed audit records`)}
          >
            <Download size={14} />
            <span>Export Audit CSV</span>
          </button>
        </div>
      </div>

      <div className="card card-compact" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <input
          className="input input-sm"
          style={{ maxWidth: 360 }}
          placeholder="Filter by actor, event, or entity..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <span className="chip chip-success">
          <Shield size={12} />
          <span>Append-Only WORM Storage Verified</span>
        </span>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Identity</th>
              <th>Event</th>
              <th>Entity</th>
              <th>Previous → New Value</th>
              <th>Reason & Source</th>
              <th>Correlation ID</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((ev) => (
              <tr key={ev.id}>
                <td className="font-mono" style={{ fontSize: 12 }}>{ev.timestamp}</td>
                <td>
                  <div style={{ fontWeight: 600 }}>{ev.actor}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>{ev.actorRole}</div>
                </td>
                <td>
                  <span className="chip chip-info">{ev.event}</span>
                </td>
                <td style={{ fontWeight: 600 }}>{ev.entity}</td>
                <td style={{ fontSize: 12 }}>
                  <span style={{ color: 'var(--color-secondary-text)' }}>{ev.previousValue}</span> →{' '}
                  <strong>{ev.newValue}</strong>
                </td>
                <td style={{ fontSize: 12 }}>
                  <div>{ev.reason}</div>
                  <div style={{ color: 'var(--color-secondary-text)' }}>{ev.source}</div>
                </td>
                <td className="font-mono" style={{ fontSize: 11.5 }}>{ev.correlationId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ==========================================================================
   Screen 17 — Administration & Configuration
   ========================================================================== */
export function AdminScreen({ onToast }: { onToast: (msg: string) => void }) {
  const [tab, setTab] = useState<'thresholds' | 'catalog' | 'sla' | 'roles'>('thresholds');
  const [criticalThreshold, setCriticalThreshold] = useState(92);
  const [standardThreshold, setStandardThreshold] = useState(80);
  const [retentionYears, setRetentionYears] = useState(7);

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Governance & Admin</span>
            <span>/</span>
            <span>Administration & Configuration</span>
          </div>
          <h1 className="page-title">Platform Administration & Rule Configuration</h1>
          <p className="page-subtitle">
            No-code configuration for AI confidence thresholds, document schemas, SLA timers, and RBAC policies.
          </p>
        </div>
        <div className="header-actions">
          <button
            className="btn btn-primary btn-sm"
            onClick={() =>
              onToast(`Saved versioned admin config (Critical Threshold ${criticalThreshold}%, Audit logged)`)
            }
          >
            <CheckCircle2 size={14} />
            <span>Save & Version Changes</span>
          </button>
        </div>
      </div>

      <div className="tabs">
        {[
          ['thresholds', 'AI Confidence Thresholds'],
          ['catalog', 'Document Catalogue & Schemas'],
          ['sla', 'SLA & Retention Rules'],
          ['roles', 'Roles & Approval Limits'],
        ].map(([id, label]) => (
          <button
            key={id}
            className={`tab-btn ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id as typeof tab)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'thresholds' && (
        <div className="card" style={{ maxWidth: 680, display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Settings size={17} color="var(--color-primary)" />
            <h2 className="card-title">Extraction Confidence Policy</h2>
          </div>
          <div>
            <label className="field-label">Critical Field Human-Verification Threshold ({criticalThreshold}%)</label>
            <input
              type="range"
              min={70}
              max={99}
              value={criticalThreshold}
              onChange={(e) => setCriticalThreshold(Number(e.target.value))}
              style={{ width: '100%' }}
            />
            <div className="field-hint">
              Fields below {criticalThreshold}% or marked Critical automatically enter QC Review.
            </div>
          </div>
          <div>
            <label className="field-label">Standard Field Exception Threshold ({standardThreshold}%)</label>
            <input
              type="range"
              min={50}
              max={95}
              value={standardThreshold}
              onChange={(e) => setStandardThreshold(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>
        </div>
      )}

      {tab === 'catalog' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Document Type</th>
                <th>Applicable Lines</th>
                <th>Schema Fields</th>
                <th>Version</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>ACORD 125 / 140 Commercial Application</strong></td>
                <td>Property, GL, Auto</td>
                <td>14 fields (7 critical)</td>
                <td className="font-mono">schema-v3.1</td>
              </tr>
              <tr>
                <td><strong>Statement of Values (SOV)</strong></td>
                <td>Commercial Property</td>
                <td>9 fields (5 critical)</td>
                <td className="font-mono">schema-v2.4</td>
              </tr>
              <tr>
                <td><strong>5-Year Valued Loss Runs</strong></td>
                <td>All Commercial Lines</td>
                <td>8 fields (4 critical)</td>
                <td className="font-mono">schema-v2.0</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {tab === 'sla' && (
        <div className="card" style={{ maxWidth: 680, display: 'grid', gap: 14 }}>
          <h2 className="card-title">Retention & SLA Timers</h2>
          <div>
            <label className="field-label">Default Active Policy Retention Period (Years)</label>
            <input
              className="input input-sm tabular-nums"
              type="number"
              value={retentionYears}
              onChange={(e) => setRetentionYears(Number(e.target.value))}
            />
          </div>
          <div className="banner banner-info">
            Legal-hold documents override scheduled purge rules automatically.
          </div>
        </div>
      )}

      {tab === 'roles' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Authority Limit</th>
                <th>Internal Notes</th>
                <th>Segregation Constraint</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Underwriter</strong></td>
                <td className="tabular-nums">Up to $10,000,000</td>
                <td>Visible</td>
                <td>Cannot approve own referred high-limit case</td>
              </tr>
              <tr>
                <td><strong>Underwriting Approver</strong></td>
                <td className="tabular-nums">Up to $25,000,000</td>
                <td>Visible</td>
                <td>Must be distinct from Document Processor</td>
              </tr>
              <tr>
                <td><strong>Customer / Broker</strong></td>
                <td>N/A</td>
                <td>Hidden</td>
                <td>Case-level & document-level ownership only</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
