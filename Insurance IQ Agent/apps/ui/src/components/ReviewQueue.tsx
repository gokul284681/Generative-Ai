import React, { useState } from 'react';
import {
  CheckSquare,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Edit3,
  Clock,
  ShieldAlert,
  ArrowRight,
  Info,
} from 'lucide-react';
import { ValidationFlag } from '../types';
import { applyReviewAction } from '../api';

interface ReviewQueueProps {
  flags: ValidationFlag[];
  documentId?: string;
  onRefreshFlags: () => Promise<void>;
  onRefreshClaims: () => Promise<void>;
}

export const ReviewQueue: React.FC<ReviewQueueProps> = ({
  flags,
  documentId,
  onRefreshFlags,
  onRefreshClaims,
}) => {
  const [selectedFlag, setSelectedFlag] = useState<ValidationFlag | null>(null);
  const [actionType, setActionType] = useState<'APPROVE' | 'EDIT' | 'REJECT'>('EDIT');
  const [correctedValue, setCorrectedValue] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [occError, setOccError] = useState<string | null>(null);
  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');

  const filteredFlags = flags.filter((f) => {
    if (filterSeverity === 'ALL') return true;
    return f.severity === filterSeverity;
  });

  const handleOpenActionModal = (flag: ValidationFlag) => {
    setSelectedFlag(flag);
    setOccError(null);
    setReason('');
    setCorrectedValue(flag.observed_value);
    setActionType('EDIT');
  };

  const handleCloseModal = () => {
    setSelectedFlag(null);
    setOccError(null);
  };

  const handleSubmitAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFlag) return;

    if (!reason.trim()) {
      setOccError('Reason is mandatory for human audit trail compliance (BR-04).');
      return;
    }

    setIsSubmitting(true);
    setOccError(null);

    try {
      await applyReviewAction({
        flagId: selectedFlag.flag_id,
        action: actionType,
        correctedValue: actionType === 'EDIT' ? correctedValue : undefined,
        reason: reason,
        version: selectedFlag.version,
      });

      await onRefreshFlags();
      await onRefreshClaims();
      handleCloseModal();
    } catch (err: any) {
      setOccError(err.message || 'Action failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Filter */}
      <div className="glass-panel p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-indigo-400" />
            <h1 className="text-lg font-bold text-white tracking-tight">Human Review &amp; Discrepancy Queue</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Resolve data anomalies, reconcile conflicting financial totals, and record auditable human corrections.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Filter Severity:</span>
          {['ALL', 'BLOCKING', 'WARNING', 'INFO'].map((sev) => (
            <button
              key={sev}
              onClick={() => setFilterSeverity(sev)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                filterSeverity === sev
                  ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                  : 'text-slate-400 hover:text-white bg-slate-900 border border-slate-800'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
      </div>

      {/* Flags List */}
      {filteredFlags.length === 0 ? (
        <div className="glass-panel p-12 text-center text-slate-400 text-xs space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
          <div className="font-semibold text-white">No Review Flags Detected</div>
          <p>All claims for this document pass deterministic validation rules.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredFlags.map((flag) => {
            const isResolved = flag.resolution_status !== 'PENDING';
            return (
              <div
                key={flag.flag_id}
                className={`glass-panel p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-4 ${
                  flag.severity === 'BLOCKING'
                    ? 'border-l-rose-500 bg-rose-950/10'
                    : flag.severity === 'WARNING'
                    ? 'border-l-amber-500 bg-amber-950/10'
                    : 'border-l-cyan-500'
                }`}
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-sm text-white">{flag.claim_number}</span>
                    <span className={`badge ${flag.severity === 'BLOCKING' ? 'badge-blocking' : 'badge-warning'}`}>
                      {flag.severity}
                    </span>
                    <span className="badge badge-neutral text-[10px] font-mono">{flag.rule_code}</span>
                    <span className="text-[11px] text-slate-400">Field: <strong className="text-slate-200">{flag.field}</strong></span>
                    <span className="text-[11px] text-slate-500">OCC Version: v{flag.version}</span>
                  </div>

                  <p className="text-xs text-slate-200 font-medium">{flag.explanation}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-slate-900/60 p-2.5 rounded border border-slate-800">
                    <div>
                      <span className="text-slate-400">Observed Value:</span>{' '}
                      <span className="font-mono text-rose-300 font-semibold">{flag.observed_value}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Expected Condition:</span>{' '}
                      <span className="font-mono text-emerald-300 font-semibold">{flag.expected_condition}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {isResolved ? (
                    <div className="text-right">
                      <span className="badge badge-success">{flag.resolution_status}</span>
                      <div className="text-[10px] text-slate-400 mt-1">Resolved in v{flag.version}</div>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleOpenActionModal(flag)}
                      className="btn btn-primary text-xs"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Review &amp; Resolve</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review Action Modal with Optimistic Concurrency Control */}
      {selectedFlag && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-lg p-6 border-indigo-500/50 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-indigo-400" />
                  <span>Review Decision — Claim {selectedFlag.claim_number}</span>
                </h3>
                <span className="text-[11px] text-slate-400">Optimistic Concurrency Version: v{selectedFlag.version}</span>
              </div>
              <button onClick={handleCloseModal} className="text-slate-400 hover:text-white text-xs">✕ Close</button>
            </div>

            {occError && (
              <div className="bg-rose-500/20 border border-rose-500 p-3 rounded-lg text-rose-200 text-xs">
                {occError}
              </div>
            )}

            <form onSubmit={handleSubmitAction} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Select Action:</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setActionType('EDIT')}
                    className={`py-2 px-3 rounded text-xs font-bold transition-all ${
                      actionType === 'EDIT'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-400'
                    }`}
                  >
                    Edit &amp; Correct Value
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionType('APPROVE')}
                    className={`py-2 px-3 rounded text-xs font-bold transition-all ${
                      actionType === 'APPROVE'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-400'
                    }`}
                  >
                    Approve As-Is
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionType('REJECT')}
                    className={`py-2 px-3 rounded text-xs font-bold transition-all ${
                      actionType === 'REJECT'
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-400'
                    }`}
                  >
                    Reject Flag
                  </button>
                </div>
              </div>

              {actionType === 'EDIT' && (
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">
                    Corrected Value for <span className="text-white">{selectedFlag.field}</span>:
                  </label>
                  <input
                    type="text"
                    value={correctedValue}
                    onChange={(e) => setCorrectedValue(e.target.value)}
                    required
                    className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white font-mono text-xs focus:outline-none focus:border-indigo-500"
                    placeholder="Enter corrected value (e.g. 4700.00)"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Original observed value: <strong className="text-rose-300 font-mono">{selectedFlag.observed_value}</strong>
                  </p>
                </div>
              )}

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">
                  Reviewer Reason / Audit Note <span className="text-rose-400">*</span>:
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                  rows={3}
                  className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white text-xs focus:outline-none focus:border-indigo-500"
                  placeholder="State reason for correction, citation verified, or reason for approval..."
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="btn btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn btn-primary text-xs"
                >
                  {isSubmitting ? 'Recording Audit Action...' : 'Save & Recalculate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
