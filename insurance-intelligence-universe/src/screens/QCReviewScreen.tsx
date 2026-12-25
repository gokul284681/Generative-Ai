import React, { useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Eye,
  Flame,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ProgressRing3D } from '../components/ui/GamificationUI';
import { useUniverse } from '../context/UniverseContext';
import type { QCQueueItem } from '../types/iiu';

export const QCReviewScreen: React.FC = () => {
  const { qcQueue, updateQCItem, setActiveScreen, streakDays, notify } = useUniverse();
  const [selectedId, setSelectedId] = useState(qcQueue[0]?.id ?? 'QC-401');
  const [comment, setComment] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | QCQueueItem['severity']>('all');

  const filtered =
    severityFilter === 'all' ? qcQueue : qcQueue.filter((q) => q.severity === severityFilter);
  const activeItem = qcQueue.find((q) => q.id === selectedId) ?? filtered[0] ?? qcQueue[0];

  const resolvedCount = qcQueue.filter((q) => q.status !== 'Pending').length;
  const qcProgressPct = Math.round((resolvedCount / Math.max(1, qcQueue.length)) * 100);

  const handleAction = (status: QCQueueItem['status']) => {
    if (!activeItem) return;
    if ((status === 'Corrected' || status === 'Returned' || status === 'Accepted') && !comment.trim()) {
      notify('Please add a brief verification note before completing this QC check.', 'warning');
      return;
    }
    updateQCItem(activeItem.id, status, comment.trim(), status === 'Accepted' || status === 'Corrected');
    setComment('');
  };

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      {/* Compliance & Quality Header */}
      <div className="bento-card p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-8 space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" /> Evidence-Gated Quality Control
          </div>
          <h1 className="text-xl sm:text-2xl font-display font-extrabold text-[var(--text-primary)]">
            Gamified QC Review Workspace
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Quality XP is awarded strictly for verified accuracy and documented evidence notes—never for skipping required checks or rubber-stamping.
          </p>
        </div>

        <div className="lg:col-span-4 flex items-center justify-end gap-5">
          <div className="text-right">
            <div className="text-xs text-[var(--text-muted)]">Protected QC Streak</div>
            <div className="flex items-center justify-end gap-1.5 text-lg font-display font-extrabold text-[var(--text-primary)]">
              <Flame className="w-5 h-5 text-amber-500" />
              <span>{streakDays} Days</span>
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400">97.8% Verified Accuracy</div>
          </div>
          <ProgressRing3D
            value={qcProgressPct}
            size={84}
            label="Queue Audit"
            sublabel={`${resolvedCount}/${qcQueue.length} done`}
            color="mint"
          />
        </div>
      </div>

      {/* Main Split QC Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Queue List */}
        <section className="lg:col-span-5 bento-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-display font-bold text-[var(--text-primary)]">
              Review Queue ({filtered.length})
            </h2>
            <select
              aria-label="Filter QC queue by severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as typeof severityFilter)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="space-y-2.5">
            {filtered.map((item) => {
              const selected = activeItem?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                    selected
                      ? 'border-blue-500 bg-blue-500/10 shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 hover:border-blue-500/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-code text-[11px] font-bold text-blue-600 dark:text-cyan-400">
                      {item.id} • {item.submissionId}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        item.severity === 'critical'
                          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          : item.severity === 'high'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                      }`}
                    >
                      {item.severity}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-bold text-[var(--text-primary)]">{item.fieldLabel}</div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span className="truncate">{item.insuredName}</span>
                    <span className="font-semibold text-[var(--text-secondary)]">{item.status}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Field Audit Detail Panel */}
        {activeItem && (
          <section className="lg:col-span-7 bento-card p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
              <div>
                <div className="text-xs font-mono-code text-blue-600 dark:text-cyan-400">
                  {activeItem.submissionId} • {activeItem.documentName}
                </div>
                <h2 className="mt-1 text-lg font-display font-extrabold text-[var(--text-primary)]">
                  {activeItem.fieldLabel}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveScreen('ai_workspace')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/35 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-cyan-300"
              >
                <Eye className="w-3.5 h-3.5" /> Inspect Highlighted Page
              </button>
            </div>

            {/* Original vs Corrected Side-by-Side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Original / Application Value
                </div>
                <div className="mt-1.5 text-base font-display font-bold text-[var(--text-primary)]">
                  {activeItem.originalValue}
                </div>
              </div>
              <div className="rounded-2xl border border-purple-500/35 bg-purple-500/10 p-4">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                  <span>AI Proposed / Evidence Value</span>
                  <span className="font-mono-code">{activeItem.confidence}% conf</span>
                </div>
                <div className="mt-1.5 text-base font-display font-bold text-[var(--text-primary)]">
                  {activeItem.aiProposedValue}
                </div>
              </div>
            </div>

            {/* Evidence Highlight Box */}
            <div className="rounded-2xl border border-cyan-500/35 bg-cyan-500/10 p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-cyan-800 dark:text-cyan-300">
                <span className="inline-flex items-center gap-1.5">
                  <AlertOctagon className="w-4 h-4" /> Highlighted Source Evidence
                </span>
                <span className="font-mono-code">{activeItem.pageRef}</span>
              </div>
              <p className="text-xs font-mono-code text-[var(--text-primary)] leading-relaxed">
                “{activeItem.evidenceSnippet}”
              </p>
            </div>

            {/* Reviewer Commentary (Mandatory Compliance Check) */}
            <div className="space-y-2">
              <label htmlFor="qc-comment" className="block text-xs font-bold text-[var(--text-primary)]">
                Reviewer Audit Comment (Required for Quality XP &amp; Audit Trail)
              </label>
              <textarea
                id="qc-comment"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Example: Verified $142,500 against Harborline carrier loss run p.2 including $24.5k reserve on #CLM-5092."
                className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
              />
              {activeItem.reviewerComment && (
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  Last logged note: {activeItem.reviewerComment}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => handleAction('Accepted')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-emerald-500"
              >
                <CheckCircle2 className="w-4 h-4" /> Accept Verified (+35 XP)
              </button>
              <button
                type="button"
                onClick={() => handleAction('Corrected')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-blue-500"
              >
                <CheckCircle2 className="w-4 h-4" /> Correct &amp; Lock (+35 XP)
              </button>
              <button
                type="button"
                onClick={() => handleAction('Returned')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300"
              >
                <RotateCcw className="w-4 h-4" /> Return to Processor
              </button>
              <button
                type="button"
                onClick={() => {
                  updateQCItem(activeItem.id, 'Returned', 'Rejected for broker re-submission', false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300"
              >
                <XCircle className="w-4 h-4" /> Reject
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
