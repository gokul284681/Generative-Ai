import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FilePlus2,
  FileUp,
  FolderOpen,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { SLAChip, SubmissionStatusChip } from '../components/StatusChip';
import type { NavId, Submission, SubmissionStatus, UserRole } from '../types/portal';

/* ==========================================================================
   Screen 02 — Submission Management
   ========================================================================== */
export function SubmissionsScreen({
  submissions,
  role,
  onSelectSubmission,
  onNavigate,
  onBulkUpdateStatus,
  onToast,
}: {
  submissions: Submission[];
  role: UserRole;
  onSelectSubmission: (id: string) => void;
  onNavigate: (nav: NavId) => void;
  onBulkUpdateStatus: (ids: string[], status: SubmissionStatus) => void;
  onToast: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [lineFilter, setLineFilter] = useState('All');
  const [onlyExceptions, setOnlyExceptions] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    return submissions.filter((s) => {
      const q = search.toLowerCase();
      const matchText =
        !q ||
        s.id.toLowerCase().includes(q) ||
        s.insuredName.toLowerCase().includes(q) ||
        s.brokerOrg.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'All' || s.status === statusFilter;
      const matchLine = lineFilter === 'All' || s.businessLine === lineFilter;
      const matchExc = !onlyExceptions || s.exceptionsCount > 0 || s.missingDocsCount > 0;
      return matchText && matchStatus && matchLine && matchExc;
    });
  }, [submissions, search, statusFilter, lineFilter, onlyExceptions]);

  const toggleAll = () => {
    if (selectedIds.length === filtered.length) setSelectedIds([]);
    else setSelectedIds(filtered.map((s) => s.id));
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Portal</span>
            <span>/</span>
            <span>Submissions</span>
          </div>
          <h1 className="page-title">Submission Management</h1>
          <p className="page-subtitle">
            Centralized commercial insurance pipeline with configurable status rules, SLA tracking, and bulk controls.
          </p>
        </div>
        <div className="header-actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onToast(`Exported ${filtered.length} submission rows`)}
          >
            <Download size={14} />
            <span>Export Results</span>
          </button>
          {(role === 'Broker' || role === 'Customer' || role === 'Intake Operations' || role === 'Team Lead') && (
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('create-submission')}>
              <FilePlus2 size={14} />
              <span>Create Submission</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card card-compact" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: 10, top: 10, color: 'var(--color-secondary-text)' }}
          />
          <input
            className="input input-sm"
            style={{ paddingLeft: 32 }}
            placeholder="Filter by ID, insured, or broker..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="select select-sm"
          style={{ width: 'auto' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option>Draft</option>
          <option>Submitted</option>
          <option>Intake Review</option>
          <option>AI Processing</option>
          <option>QC Review</option>
          <option>Underwriting Review</option>
          <option>Pending Information</option>
          <option>Approved</option>
          <option>Referred</option>
        </select>
        <select
          className="select select-sm"
          style={{ width: 'auto' }}
          value={lineFilter}
          onChange={(e) => setLineFilter(e.target.value)}
        >
          <option value="All">All Commercial Lines</option>
          <option>Commercial Property</option>
          <option>General Liability</option>
          <option>Cyber Liability</option>
          <option>Workers Comp</option>
          <option>Commercial Auto</option>
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={onlyExceptions}
            onChange={(e) => setOnlyExceptions(e.target.checked)}
          />
          <span>Exceptions / Missing Docs Only</span>
        </label>
      </div>

      {selectedIds.length > 0 && (
        <div className="banner banner-info" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <span>
            <strong>{selectedIds.length}</strong> submission(s) selected for bulk action.
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                onBulkUpdateStatus(selectedIds, 'QC Review');
                setSelectedIds([]);
              }}
            >
              Route to QC Review
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                onToast(`Sent missing-document reminders for ${selectedIds.length} case(s)`);
                setSelectedIds([]);
              }}
            >
              Request Missing Info
            </button>
          </div>
        </div>
      )}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 38 }}>
                <input
                  type="checkbox"
                  aria-label="Select all submissions"
                  checked={filtered.length > 0 && selectedIds.length === filtered.length}
                  onChange={toggleAll}
                />
              </th>
              <th>Submission ID</th>
              <th>Insured / Customer</th>
              <th>Broker</th>
              <th>Business Line</th>
              <th>Effective</th>
              <th>Docs</th>
              <th>Status</th>
              <th>Underwriter</th>
              <th>SLA</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s) => (
              <tr key={s.id}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Select ${s.id}`}
                    checked={selectedIds.includes(s.id)}
                    onChange={() => toggleOne(s.id)}
                  />
                </td>
                <td className="font-mono" style={{ fontWeight: 600 }}>
                  {s.id}
                </td>
                <td>
                  <div style={{ fontWeight: 600 }}>{s.insuredName}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>
                    Limit ${(s.requestedLimit / 1_000_000).toFixed(1)}M · {s.priority}
                  </div>
                </td>
                <td>
                  <div>{s.brokerOrg}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>{s.brokerContact}</div>
                </td>
                <td>
                  <div>{s.businessLine}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>{s.policyType}</div>
                </td>
                <td className="tabular-nums">{s.effectiveDate}</td>
                <td className="tabular-nums">
                  {s.documentCount}
                  {s.missingDocsCount > 0 && (
                    <span className="chip chip-warning" style={{ marginLeft: 6 }}>
                      {s.missingDocsCount} missing
                    </span>
                  )}
                </td>
                <td>
                  <SubmissionStatusChip status={s.status} />
                </td>
                <td>{s.assignedUnderwriter}</td>
                <td>
                  <SLAChip status={s.slaStatus} due={s.slaDue} />
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        onSelectSubmission(s.id);
                        onNavigate('doc-processing');
                      }}
                    >
                      <FolderOpen size={13} />
                      <span>Open</span>
                    </button>
                    <button
                      className="btn btn-tertiary btn-sm"
                      onClick={() => {
                        onSelectSubmission(s.id);
                        onNavigate('upload');
                      }}
                      title="Upload documents"
                    >
                      <FileUp size={13} />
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
   Screen 03 — Create Submission (Multi-Step + Autosave + Duplicate Check)
   ========================================================================== */
export function CreateSubmissionScreen({
  existingSubmissions,
  onCreate,
  onCancel,
}: {
  existingSubmissions: Submission[];
  onCreate: (sub: Submission) => void;
  onCancel: () => void;
}) {
  const [step, setStep] = useState(1);
  const [insuredName, setInsuredName] = useState('');
  const [tradingName, setTradingName] = useState('');
  const [regNo, setRegNo] = useState('US-DE-8841920');
  const [address, setAddress] = useState('420 Harbor Blvd, Seattle, WA 98101');
  const [businessLine, setBusinessLine] = useState<Submission['businessLine']>('Commercial Property');
  const [requestedLimit, setRequestedLimit] = useState('10000000');
  const [effectiveDate, setEffectiveDate] = useState('2027-01-01');
  const [brokerOrg, setBrokerOrg] = useState('Marsh & Sterling Commercial');
  const [brokerContact, setBrokerContact] = useState('Elena Vance');
  const [priority, setPriority] = useState<Submission['priority']>('High');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const duplicateMatch = existingSubmissions.find(
    (s) =>
      (insuredName && s.insuredName.toLowerCase().includes(insuredName.toLowerCase())) ||
      (regNo && s.regNo.toLowerCase() === regNo.toLowerCase())
  );

  const validateStep = () => {
    const nextErr: Record<string, string> = {};
    if (step === 1) {
      if (!insuredName.trim()) nextErr.insuredName = 'Insured legal name is required.';
      if (!regNo.trim()) nextErr.regNo = 'Business registration / FEIN is required.';
    }
    if (step === 2) {
      if (!requestedLimit || Number(requestedLimit) <= 0) nextErr.requestedLimit = 'Enter a valid requested limit.';
    }
    setErrors(nextErr);
    return Object.keys(nextErr).length === 0;
  };

  const handleSubmit = () => {
    const id = `SUB-2026-${Math.floor(4825 + Math.random() * 150)}`;
    onCreate({
      id,
      insuredName: insuredName.trim() || 'Pacific Timber Logistics LLC',
      tradingName: tradingName.trim() || insuredName.trim() || 'Pacific Timber',
      regNo,
      brokerOrg,
      brokerContact,
      businessLine,
      policyType: `${businessLine} Primary`,
      effectiveDate,
      receivedDate: '2026-12-06',
      documentCount: 1,
      status: 'Submitted',
      assignedUnderwriter: 'Marcus Thorne',
      assignedProcessor: 'Priya Nair',
      priority,
      slaStatus: 'On Track',
      slaDue: '2d 0h',
      requestedLimit: Number(requestedLimit) || 10000000,
      annualRevenue: 18500000,
      missingDocsCount: 0,
      exceptionsCount: 0,
      aiConfidenceAvg: 94,
    });
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Submissions</span>
            <span>/</span>
            <span>Create Submission</span>
          </div>
          <h1 className="page-title">Register New Commercial Submission</h1>
          <p className="page-subtitle">Autosaved draft · Dynamic product fields · Real-time duplicate detection</p>
        </div>
        <div className="header-actions">
          <span className="chip chip-success">
            <CheckCircle2 size={13} />
            <span>Draft autosaved 12s ago</span>
          </span>
          <button className="btn btn-secondary btn-sm" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>

      {duplicateMatch && (
        <div className="banner banner-warning" role="alert">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Potential Duplicate Submission Detected:</strong> Registration number{' '}
            <code>{duplicateMatch.regNo}</code> matches active case{' '}
            <strong className="font-mono">{duplicateMatch.id}</strong> ({duplicateMatch.insuredName}, Status:{' '}
            {duplicateMatch.status}). Verify before creating a duplicate record.
          </div>
        </div>
      )}

      {/* Progress Indicator */}
      <div className="card card-compact" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {[
          [1, 'A. Customer Info'],
          [2, 'B. Insurance Coverage'],
          [3, 'C. Broker & Routing'],
          [4, 'D. Initial Documents & Submit'],
        ].map(([num, label]) => (
          <button
            key={num}
            className={`btn btn-sm ${step === num ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setStep(Number(num))}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="card" style={{ maxWidth: 820 }}>
        {step === 1 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label className="field-label">Insured Legal Name *</label>
              <input
                className={`input ${errors.insuredName ? 'error' : ''}`}
                placeholder="e.g., Harborview Cold Storage Inc."
                value={insuredName}
                onChange={(e) => setInsuredName(e.target.value)}
              />
              {errors.insuredName && <div className="field-error">{errors.insuredName}</div>}
            </div>
            <div>
              <label className="field-label">Trading / DBA Name</label>
              <input
                className="input"
                placeholder="Optional DBA"
                value={tradingName}
                onChange={(e) => setTradingName(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">Business Registration / FEIN *</label>
              <input
                className={`input font-mono ${errors.regNo ? 'error' : ''}`}
                value={regNo}
                onChange={(e) => setRegNo(e.target.value)}
              />
              <div className="field-hint">Tip: US-DE-8841920 triggers live duplicate detection demo.</div>
            </div>
            <div>
              <label className="field-label">Primary Business Address</label>
              <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label className="field-label">Commercial Product / Business Line</label>
              <select
                className="select"
                value={businessLine}
                onChange={(e) => setBusinessLine(e.target.value as Submission['businessLine'])}
              >
                <option>Commercial Property</option>
                <option>General Liability</option>
                <option>Cyber Liability</option>
                <option>Workers Comp</option>
                <option>Commercial Auto</option>
              </select>
            </div>
            <div>
              <label className="field-label">Requested Limit (USD) *</label>
              <input
                className="input tabular-nums"
                type="number"
                value={requestedLimit}
                onChange={(e) => setRequestedLimit(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">Effective Date</label>
              <input
                className="input"
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">
                {businessLine === 'Commercial Property'
                  ? 'Total Insured Value (TIV) & Sprinkler Class'
                  : businessLine === 'Cyber Liability'
                  ? 'PII/PHI Record Volume & MFA Status'
                  : 'Primary Exposure Basis'}
              </label>
              <input
                className="input"
                defaultValue={
                  businessLine === 'Commercial Property'
                    ? 'NFPA-13 100% Sprinklered · Masonry Non-Combustible'
                    : 'MFA Enforced · Quarterly Pen-Test'
                }
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label className="field-label">Broker Organization</label>
              <input className="input" value={brokerOrg} onChange={(e) => setBrokerOrg(e.target.value)} />
            </div>
            <div>
              <label className="field-label">Broker Contact</label>
              <input className="input" value={brokerContact} onChange={(e) => setBrokerContact(e.target.value)} />
            </div>
            <div>
              <label className="field-label">Submission Priority</label>
              <select
                className="select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Submission['priority'])}
              >
                <option>Urgent</option>
                <option>High</option>
                <option>Normal</option>
                <option>Low</option>
              </select>
            </div>
            <div>
              <label className="field-label">Submission Source</label>
              <select className="select" defaultValue="Broker Portal">
                <option>Broker Portal</option>
                <option>Customer Direct</option>
                <option>Email Intake</option>
                <option>API Integration</option>
              </select>
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label className="field-label">Intake Notes</label>
              <textarea
                className="textarea"
                rows={3}
                placeholder="Special underwriting instructions or renewal context..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div style={{ display: 'grid', gap: 14 }}>
            <div className="banner banner-info">
              <span>
                Ready to register <strong>{insuredName || 'New Commercial Insured'}</strong> under{' '}
                <strong>{businessLine}</strong>. AI classification & OCR will start immediately upon submission.
              </span>
            </div>
            <div
              style={{
                border: '2px dashed var(--color-border-strong)',
                borderRadius: 'var(--radius-lg)',
                padding: 28,
                textAlign: 'center',
                background: 'var(--color-app-bg)',
              }}
            >
              <UploadCloud size={28} color="var(--color-primary)" />
              <div style={{ fontWeight: 600, marginTop: 8 }}>Attach ACORD 125/140, SOV, or Loss Runs</div>
              <div style={{ fontSize: 12.5, color: 'var(--color-secondary-text)' }}>
                PDF, DOCX, XLSX, PNG, TIFF supported up to 50 MB per file
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22 }}>
          <button className="btn btn-secondary" disabled={step === 1} onClick={() => setStep((s) => s - 1)}>
            Previous
          </button>
          {step < 4 ? (
            <button
              className="btn btn-primary"
              onClick={() => {
                if (validateStep()) setStep((s) => s + 1);
              }}
            >
              Continue
            </button>
          ) : (
            <button className="btn btn-primary" onClick={handleSubmit}>
              Submit & Start AI Processing
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/* ==========================================================================
   Screen 04 — Individual Document Upload
   ========================================================================== */
interface UploadQueueItem {
  id: string;
  name: string;
  size: string;
  progress: number;
  status: 'Queued' | 'Uploading' | 'Uploaded' | 'Validation' | 'Processing' | 'Completed' | 'Failed';
  errorMsg?: string;
  duplicate?: boolean;
}

export function IndividualUploadScreen({
  submission,
  onNavigate,
  onToast,
}: {
  submission: Submission;
  onNavigate: (nav: NavId) => void;
  onToast: (msg: string) => void;
}) {
  const [queue, setQueue] = useState<UploadQueueItem[]>([
    {
      id: 'UP-1',
      name: 'ABC_5Yr_Carrier_LossRuns_Valued.pdf',
      size: '2.4 MB',
      progress: 100,
      status: 'Completed',
    },
    {
      id: 'UP-2',
      name: 'ABC_Statement_of_Values_2026.xlsx',
      size: '840 KB',
      progress: 100,
      status: 'Validation',
      duplicate: true,
      errorMsg: 'Duplicate SHA-256 hash matches DOC-9002. Replace version or skip.',
    },
    {
      id: 'UP-3',
      name: 'Sprinkler_Inspection_Encrypted.pdf',
      size: '4.1 MB',
      progress: 65,
      status: 'Failed',
      errorMsg: 'File is password-protected. Remove PDF encryption and retry.',
    },
  ]);

  const handleSimulatedDrop = (files: FileList | null) => {
    const names = files && files.length > 0 ? Array.from(files).map((f) => f.name) : ['ACORD_140_Endorsement_Addendum.pdf'];
    const newItems: UploadQueueItem[] = names.map((name, i) => ({
      id: `UP-${Date.now()}-${i}`,
      name,
      size: '1.8 MB',
      progress: 100,
      status: 'Processing',
    }));
    setQueue((prev) => [...newItems, ...prev]);
    onToast(`Uploaded ${newItems.length} document(s) to ${submission.id} — AI OCR started`);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Submissions</span>
            <span>/</span>
            <span className="font-mono">{submission.id}</span>
            <span>/</span>
            <span>Document Upload</span>
          </div>
          <h1 className="page-title">Individual Document Upload</h1>
          <p className="page-subtitle">
            Uploading to <strong>{submission.insuredName}</strong> ({submission.businessLine}) · Sha-256 duplicate guard active
          </p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('doc-processing')}>
            Open Document Workspace
          </button>
        </div>
      </div>

      {/* Submission summary strip */}
      <div className="card card-compact" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>SUBMISSION</div>
          <strong className="font-mono">{submission.id}</strong> — {submission.insuredName}
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>BROKER</div>
          <strong>{submission.brokerOrg}</strong>
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>CURRENT STATUS</div>
          <SubmissionStatusChip status={submission.status} />
        </div>
      </div>

      {/* Dropzone */}
      <label
        style={{
          border: '2px dashed var(--color-primary)',
          borderRadius: 'var(--radius-lg)',
          padding: 36,
          textAlign: 'center',
          background: 'var(--color-surface)',
          cursor: 'pointer',
          display: 'block',
        }}
      >
        <input
          type="file"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => handleSimulatedDrop(e.target.files)}
        />
        <UploadCloud size={34} color="var(--color-primary)" />
        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 16, marginTop: 10 }}>
          Drag and drop commercial insurance documents here, or click to browse
        </div>
        <div style={{ fontSize: 13, color: 'var(--color-secondary-text)', marginTop: 4 }}>
          Supported: PDF, DOCX, XLSX, CSV, PNG, JPEG, TIFF · Max 50 MB/file · Automatic virus scan & OCR
        </div>
        <span className="btn btn-primary btn-sm" style={{ marginTop: 14 }}>
          Select Files
        </span>
      </label>

      {/* Queue List */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Upload & Validation Queue ({queue.length})</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => handleSimulatedDrop(null)}>
            Simulate Multi-File Upload
          </button>
        </div>
        <div style={{ display: 'grid', gap: 10 }}>
          {queue.map((item) => (
            <div
              key={item.id}
              className="card card-compact"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: '1 1 280px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong>{item.name}</strong>
                  <span style={{ fontSize: 12, color: 'var(--color-secondary-text)' }}>{item.size}</span>
                  {item.duplicate && <span className="chip chip-warning">Duplicate Detected</span>}
                </div>
                {item.errorMsg && (
                  <div style={{ fontSize: 12.5, color: 'var(--color-error)', marginTop: 4 }}>{item.errorMsg}</div>
                )}
                <div className="progress-track" style={{ marginTop: 8, maxWidth: 360 }}>
                  <div
                    className="progress-fill"
                    style={{
                      width: `${item.progress}%`,
                      background: item.status === 'Failed' ? 'var(--color-error)' : 'var(--color-primary)',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  className={`chip ${
                    item.status === 'Completed'
                      ? 'chip-success'
                      : item.status === 'Failed'
                      ? 'chip-error'
                      : 'chip-info'
                  }`}
                >
                  <span>{item.status}</span>
                </span>
                {item.status === 'Failed' && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setQueue((prev) =>
                        prev.map((q) =>
                          q.id === item.id ? { ...q, status: 'Processing', progress: 100, errorMsg: undefined } : q
                        )
                      )
                    }
                  >
                    <RefreshCw size={13} />
                    <span>Retry</span>
                  </button>
                )}
                <button
                  className="icon-btn"
                  style={{ width: 30, height: 30 }}
                  aria-label={`Remove ${item.name}`}
                  onClick={() => setQueue((prev) => prev.filter((q) => q.id !== item.id))}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
