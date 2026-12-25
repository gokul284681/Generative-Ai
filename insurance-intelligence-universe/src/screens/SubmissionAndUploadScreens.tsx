import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  CloudUpload,
  FileCheck2,
  FilePlus2,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { ThreeUploadCloud } from '../components/3d/ThreeUploadCloud';
import { useUniverse } from '../context/UniverseContext';
import type { SubmissionRecord } from '../types/iiu';

export const SubmissionsScreen: React.FC = () => {
  const { submissions, setActiveScreen, notify } = useUniverse();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return submissions
      .filter((s) => {
        const matchQ =
          s.id.toLowerCase().includes(q) ||
          s.insuredName.toLowerCase().includes(q) ||
          s.broker.toLowerCase().includes(q) ||
          s.product.toLowerCase().includes(q);
        const matchStatus = statusFilter === 'All' || s.status === statusFilter;
        return matchQ && matchStatus;
      })
      .sort((a, b) =>
        sortAsc ? a.effectiveDate.localeCompare(b.effectiveDate) : b.effectiveDate.localeCompare(a.effectiveDate),
      );
  }, [submissions, query, statusFilter, sortAsc]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      <div className="bento-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-display font-extrabold text-[var(--text-primary)]">
            Submission Management
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Track commercial insurance submissions, SLA timers, priority queues, and document readiness
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveScreen('create_submission')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow"
          >
            <FilePlus2 className="w-3.5 h-3.5" /> New Submission
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen('upload_centre')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold"
          >
            <CloudUpload className="w-3.5 h-3.5" /> Bulk Upload
          </button>
        </div>
      </div>

      {/* Filters & Bulk Actions */}
      <div className="bento-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--text-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ID, insured, broker, product..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
          <select
            aria-label="Filter submissions by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold"
          >
            <option value="All">All Stages</option>
            <option value="Intake">Intake</option>
            <option value="AI Processing">AI Processing</option>
            <option value="QC Review">QC Review</option>
            <option value="Underwriting">Underwriting</option>
            <option value="Approval Pending">Approval Pending</option>
            <option value="Bound">Bound</option>
          </select>
          <button
            type="button"
            onClick={() => setSortAsc((s) => !s)}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold"
          >
            <ArrowUpDown className="w-3.5 h-3.5" /> Eff. Date {sortAsc ? '↑' : '↓'}
          </button>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-blue-600 dark:text-cyan-400">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              onClick={() => {
                notify(`Assigned ${selectedIds.length} submission(s) to Priority QC Pod.`, 'info');
                setSelectedIds([]);
              }}
              className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Route to QC Pod
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bento-card p-4 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
              <th className="py-2.5 px-2">Sel</th>
              <th className="py-2.5 px-3">Submission ID</th>
              <th className="py-2.5 px-3">Insured &amp; Broker</th>
              <th className="py-2.5 px-3">Product</th>
              <th className="py-2.5 px-3">Effective</th>
              <th className="py-2.5 px-3">Docs</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Team</th>
              <th className="py-2.5 px-3">SLA</th>
              <th className="py-2.5 px-3">Priority</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-blue-500/5">
                <td className="py-3 px-2">
                  <input
                    type="checkbox"
                    aria-label={`Select ${s.id}`}
                    checked={selectedIds.includes(s.id)}
                    onChange={() => toggleSelect(s.id)}
                  />
                </td>
                <td className="py-3 px-3 font-mono-code font-bold text-blue-600 dark:text-cyan-400">
                  <button
                    type="button"
                    onClick={() => setActiveScreen('ai_workspace')}
                    className="hover:underline"
                  >
                    {s.id}
                  </button>
                </td>
                <td className="py-3 px-3">
                  <div className="font-bold text-[var(--text-primary)]">{s.insuredName}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">{s.broker}</div>
                </td>
                <td className="py-3 px-3 text-[var(--text-secondary)]">{s.product}</td>
                <td className="py-3 px-3 font-mono-code">{s.effectiveDate}</td>
                <td className="py-3 px-3 font-semibold">{s.documentCount} files</td>
                <td className="py-3 px-3">
                  <span className="px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold">
                    {s.status}
                  </span>
                </td>
                <td className="py-3 px-3 text-[var(--text-secondary)]">{s.assignedTeam}</td>
                <td className="py-3 px-3">
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      s.slaStatus === 'At Risk'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {s.slaStatus}
                  </span>
                </td>
                <td className="py-3 px-3 font-semibold">{s.priority}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const CreateSubmissionScreen: React.FC = () => {
  const { addSubmission, setActiveScreen } = useUniverse();
  const [step, setStep] = useState(1);
  const [insuredName, setInsuredName] = useState('Pacific Cascade Manufacturing Inc.');
  const [naics, setNaics] = useState('332710 — Machine Shops');
  const [broker, setBroker] = useState('Aegis Risk Partners');
  const [product, setProduct] = useState('Commercial Package + Property');
  const [effectiveDate, setEffectiveDate] = useState('2027-01-15');
  const [limitReq, setLimitReq] = useState('$15,000,000 TIV / $2M GL');

  const steps = ['Customer & Business', 'Insurance & Broker', 'Coverage & Dates', 'Doc Checklist'];

  const handleSubmit = () => {
    const created: SubmissionRecord = {
      id: `SUB-2026-${Math.floor(8850 + Math.random() * 140)}`,
      insuredName,
      broker,
      product,
      effectiveDate,
      documentCount: 4,
      status: 'Intake',
      assignedTeam: 'Commercial Intake Pod A',
      slaStatus: 'On Track',
      slaHoursRemaining: 48,
      priority: 'High',
      premiumEstimate: '$215,000',
      completeness: 100,
    };
    addSubmission(created);
    setActiveScreen('upload_centre');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="bento-card p-6 space-y-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-3 py-1 text-[11px] font-bold text-blue-700 dark:text-cyan-300">
            <Sparkles className="w-3.5 h-3.5" /> Guided Commercial Intake Wizard
          </span>
          <h1 className="mt-2 text-xl font-display font-extrabold text-[var(--text-primary)]">
            Create New Submission
          </h1>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-4 gap-2">
          {steps.map((label, i) => {
            const n = i + 1;
            const active = step === n;
            const done = step > n;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStep(n)}
                className={`rounded-xl border p-2.5 text-left text-xs transition-all ${
                  active
                    ? 'border-blue-500 bg-blue-500/10 font-bold'
                    : done
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-[var(--border-subtle)] opacity-70'
                }`}
              >
                <div className="text-[10px] font-mono-code">Step 0{n}</div>
                <div className="truncate">{label}</div>
              </button>
            );
          })}
        </div>

        {step === 1 && (
          <div className="space-y-3">
            <label className="block text-xs font-semibold">
              Insured Legal Name
              <input
                value={insuredName}
                onChange={(e) => setInsuredName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
            </label>
            <label className="block text-xs font-semibold">
              Business Classification (NAICS)
              <input
                value={naics}
                onChange={(e) => setNaics(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <label className="block text-xs font-semibold">
              Brokerage / Agency
              <input
                value={broker}
                onChange={(e) => setBroker(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
            </label>
            <label className="block text-xs font-semibold">
              Commercial Insurance Product
              <input
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
            </label>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <label className="block text-xs font-semibold">
              Requested Coverage &amp; Limits
              <input
                value={limitReq}
                onChange={(e) => setLimitReq(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
            </label>
            <label className="block text-xs font-semibold">
              Proposed Effective Date
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
            </label>
          </div>
        )}

        {step === 4 && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2 text-xs">
            <div className="font-bold text-emerald-700 dark:text-emerald-300">
              Required Document Checklist Ready
            </div>
            <ul className="space-y-1 text-[var(--text-secondary)]">
              <li>• ACORD 125 &amp; 126 Commercial Application</li>
              <li>• 5-Year Carrier Valued Loss Runs</li>
              <li>• Statement of Values (SOV) Schedule</li>
              <li>• Audited FY25 Financial Summary</li>
            </ul>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="rounded-xl border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            Previous
          </button>
          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 px-5 py-2 text-xs font-semibold text-white shadow"
            >
              Create Submission &amp; Upload Docs (+30 XP)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface UploadedFileState {
  id: string;
  name: string;
  size: string;
  progress: number;
  status: 'Validated' | 'Duplicate Flagged' | 'Failed';
}

export const UploadCentreScreen: React.FC = () => {
  const { reducedMotion, soundNotify, awardXP, setActiveScreen } = useUniverse();
  const [files, setFiles] = useState<UploadedFileState[]>([
    { id: 'u1', name: 'Pacific_ACORD_125.pdf', size: '2.4 MB', progress: 100, status: 'Validated' },
    { id: 'u2', name: 'Pacific_LossRuns_5Yr.pdf', size: '4.1 MB', progress: 100, status: 'Validated' },
    { id: 'u3', name: 'Pacific_LossRuns_Copy.pdf', size: '4.1 MB', progress: 100, status: 'Duplicate Flagged' },
  ]);

  const addSimulatedUpload = (e?: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e?.target.files?.[0]?.name ?? `Commercial_Schedule_${files.length + 1}.pdf`;
    setFiles((prev) => [
      { id: `u-${Date.now()}`, name: picked, size: '1.8 MB', progress: 100, status: 'Validated' },
      ...prev,
    ]);
    soundNotify('upload');
    awardXP(15, `Uploaded & validated ${picked}`, '3D Upload Centre', 'SLA');
  };

  return (
    <div className="space-y-5 max-w-[1280px] mx-auto">
      <div className="bento-card p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5">
          <ThreeUploadCloud stackCount={files.length} uploading={false} reducedMotion={reducedMotion} />
        </div>
        <div className="lg:col-span-7 space-y-3">
          <h1 className="text-xl sm:text-2xl font-display font-extrabold text-[var(--text-primary)]">
            3D Document Upload Centre
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Drag and drop commercial PDFs, Excel SOVs, or loss runs. Files undergo instant MIME validation, SHA-256 duplicate detection, and encrypted staging.
          </p>

          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-blue-500/45 bg-blue-500/5 p-6 cursor-pointer hover:bg-blue-500/10 transition-colors">
            <CloudUpload className="w-8 h-8 text-blue-600 dark:text-cyan-400 mb-2" />
            <span className="text-xs font-bold text-[var(--text-primary)]">
              Drop files here or click to select multiple PDFs / XLSX
            </span>
            <input type="file" className="hidden" onChange={addSimulatedUpload} />
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => addSimulatedUpload()}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow"
            >
              Simulate Sample PDF Drop
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen('batch_centre')}
              className="rounded-xl border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold"
            >
              Open Batch Command Centre
            </button>
          </div>
        </div>
      </div>

      <div className="bento-card p-5 space-y-3">
        <h2 className="text-sm font-display font-bold text-[var(--text-primary)]">
          Upload Stack Queue ({files.length} files)
        </h2>
        <div className="space-y-2.5">
          {files.map((f) => (
            <div
              key={f.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                {f.status === 'Validated' ? (
                  <FileCheck2 className="w-5 h-5 text-emerald-500" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                )}
                <div>
                  <div className="text-xs font-bold text-[var(--text-primary)]">{f.name}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {f.size} • {f.progress}% uploaded
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                    f.status === 'Validated'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {f.status === 'Validated' ? (
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Validated
                    </span>
                  ) : (
                    f.status
                  )}
                </span>
                {f.status !== 'Validated' && (
                  <button
                    type="button"
                    onClick={() =>
                      setFiles((prev) =>
                        prev.map((x) => (x.id === f.id ? { ...x, status: 'Validated' } : x)),
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-semibold"
                  >
                    <RefreshCw className="w-3 h-3" /> Keep Distinct
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
