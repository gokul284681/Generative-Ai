import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  Gavel,
  Shield,
  Sparkles,
} from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';

export const ExceptionsScreen: React.FC = () => {
  const { exceptions, resolveException, setActiveScreen } = useUniverse();

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      <div className="bento-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-display font-extrabold text-[var(--text-primary)]">
            Interactive Exception Management Centre
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Resolve missing documents, duplicate uploads, low-confidence extractions, and cross-document conflicts (+40 Quality XP per verified fix)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {exceptions.map((ex) => (
          <div key={ex.id} className="bento-card p-5 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-code text-xs font-bold text-blue-600 dark:text-cyan-400">
                  {ex.id} • {ex.submissionId}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                    ex.status === 'Resolved'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : ex.severity === 'critical'
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {ex.status === 'Resolved' ? 'Resolved' : ex.severity}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-purple-600 dark:text-purple-400">
                <FileWarning className="w-3.5 h-3.5" /> {ex.type}
              </div>
              <h2 className="text-sm font-display font-bold text-[var(--text-primary)]">{ex.title}</h2>
              <p className="text-xs text-[var(--text-secondary)]">{ex.detail}</p>
              <div className="text-[11px] font-mono-code text-[var(--text-muted)]">
                Evidence: {ex.evidenceRef} • Owner: {ex.assignedTo}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={ex.status === 'Resolved'}
                onClick={() => resolveException(ex.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  ex.status === 'Resolved'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-gradient-to-r from-blue-600 to-emerald-600 text-white shadow'
                }`}
              >
                {ex.status === 'Resolved' ? 'Resolved & Logged' : 'Resolve with Evidence (+40 XP)'}
              </button>
              <button
                type="button"
                onClick={() => setActiveScreen('ai_workspace')}
                className="rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs font-semibold"
              >
                Inspect Docs
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const UnderwritingScreen: React.FC = () => {
  const { notify, setActiveScreen } = useUniverse();
  const [uwNotes, setUwNotes] = useState(
    'Refrigerated warehousing fleet has 1 open forklift claim (#CLM-5092, $24.5k reserve). Property SOV ($24.85M TIV) verified across 14 hubs.',
  );

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      <div className="bento-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-3 py-1 text-[11px] font-bold text-blue-700 dark:text-cyan-300">
            <Shield className="w-3.5 h-3.5" /> Underwriting Governance Mode — Celebratory Gamification Muted
          </div>
          <h1 className="mt-2 text-xl font-display font-extrabold text-[var(--text-primary)]">
            Underwriting Workspace — SUB-2026-8841 (Meridian Cold Chain)
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setActiveScreen('approval_centre')}
          className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
        >
          Route to Approval Centre
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bento-card p-5 space-y-4">
          <h2 className="text-sm font-display font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-500" /> AI-Generated Risk &amp; Evidence Summary
          </h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            <strong>Business Profile:</strong> Meridian Cold Chain Logistics LLC (NAICS 493120), 14 temperature-controlled facilities ($24,850,000 TIV), requesting $2M/$4M GL and $25,000 AOP Property deductible effective 2026-12-15.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
              <div className="font-bold text-emerald-700 dark:text-emerald-300">TIV Reconciliation</div>
              <div className="mt-1">100% Match ($24.85M)</div>
            </div>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
              <div className="font-bold text-amber-700 dark:text-amber-300">Loss Ratio Signal</div>
              <div className="mt-1">$142.5k 5-yr Incurred (1 Open)</div>
            </div>
            <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3">
              <div className="font-bold text-blue-700 dark:text-cyan-300">Missing Info</div>
              <div className="mt-1">2025 Fleet Driver MVR</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="uw-notes" className="block text-xs font-bold text-[var(--text-primary)]">
              Underwriter Assessment Notes
            </label>
            <textarea
              id="uw-notes"
              rows={3}
              value={uwNotes}
              onChange={(e) => setUwNotes(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => notify('Requested 2025 Fleet Driver MVR from broker Aegis Risk Partners.', 'info')}
              className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300"
            >
              Request Additional Info
            </button>
            <button
              type="button"
              onClick={() => notify('Recommended terms logged for Senior UW Authority review.', 'info')}
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Recommend &amp; Refer
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bento-card p-5 space-y-3">
          <h2 className="text-sm font-display font-bold text-[var(--text-primary)]">
            Risk Indicators &amp; Evidence Links
          </h2>
          {[
            { label: 'Ammonia Refrigeration Exposure (Chicago Hub)', level: 'Moderate', cite: 'SOV Loc 01' },
            { label: 'Open Forklift Dock Claim (#CLM-5092)', level: 'Elevated', cite: 'LossRun p.1' },
            { label: 'Sprinkler & Central Station Alarm', level: 'Verified', cite: 'ACORD 125 p.2' },
          ].map((r) => (
            <div key={r.label} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-3 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-[var(--text-primary)]">{r.label}</div>
                <div className="text-[11px] font-mono-code text-[var(--text-muted)]">{r.cite}</div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] font-semibold">{r.level}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ApprovalCentreScreen: React.FC = () => {
  const { notify } = useUniverse();
  const [decisionStatus, setDecisionStatus] = useState<'Pending' | 'Approved' | 'Referred' | 'Declined'>('Pending');
  const [confirmAction, setConfirmAction] = useState<'Approved' | 'Referred' | 'Declined' | null>(null);

  return (
    <div className="space-y-5 max-w-[1280px] mx-auto">
      <div className="bento-card p-5 space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-500/15 px-3 py-1 text-[11px] font-bold text-[var(--text-secondary)]">
          <Gavel className="w-3.5 h-3.5" /> Strict Authority Governance — Zero Gamified Celebrations
        </div>
        <h1 className="text-xl font-display font-extrabold text-[var(--text-primary)]">
          Underwriting Approval Centre
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          All authority decisions require explicit confirmation and write an immutable audit record.
        </p>
      </div>

      <div className="bento-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono-code text-xs font-bold text-blue-600 dark:text-cyan-400">
              SUB-2026-8839 • Authority Tier 3 (&gt; $15M Coastal CAT TIV)
            </span>
            <h2 className="text-base font-display font-bold text-[var(--text-primary)] mt-1">
              Northstar Coastal Warehousing — Commercial Property (CAT) — $690,000 Est. Premium
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full bg-blue-500/15 text-xs font-bold text-blue-700 dark:text-blue-300">
            Decision: {decisionStatus}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] p-3">
            <div className="font-bold text-[var(--text-muted)]">Approval Hierarchy</div>
            <div className="mt-1 font-semibold">1. QC Verified → 2. UW Recommended → 3. SVP Authority</div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] p-3">
            <div className="font-bold text-[var(--text-muted)]">Supporting Evidence</div>
            <div className="mt-1 font-semibold">PE-Stamped FM 1-90 Roof Certificate (p.9 &amp; p.14)</div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] p-3">
            <div className="font-bold text-[var(--text-muted)]">Referral Note</div>
            <div className="mt-1 font-semibold">Coastal wind deductible set at 3% Named Storm</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setConfirmAction('Approved')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
          >
            <CheckCircle2 className="w-4 h-4" /> Approve Terms
          </button>
          <button
            type="button"
            onClick={() => setConfirmAction('Referred')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300"
          >
            <AlertTriangle className="w-4 h-4" /> Refer to Chief Underwriter
          </button>
          <button
            type="button"
            onClick={() => setConfirmAction('Declined')}
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300"
          >
            Decline Submission
          </button>
        </div>

        {confirmAction && (
          <div className="rounded-2xl border border-blue-500/40 bg-[var(--bg-subtle)] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-semibold text-[var(--text-primary)]">
              Confirm formal authority decision: <strong>{confirmAction}</strong> for SUB-2026-8839? (Logged to immutable audit ledger)
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDecisionStatus(confirmAction);
                  setConfirmAction(null);
                  notify(`Formal decision "${confirmAction}" committed to audit trail.`, 'info');
                }}
                className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                Confirm &amp; Sign
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="rounded-xl border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
