import React from 'react';
import { FileText, CheckCircle2, AlertTriangle, ShieldCheck, Tag, Sparkles } from 'lucide-react';
import { RenewalSummary } from '../types';

interface RenewalSummaryViewProps {
  summary: RenewalSummary | null;
  documentFilename?: string;
  onRefreshSummary: () => Promise<void>;
}

export const RenewalSummaryView: React.FC<RenewalSummaryViewProps> = ({
  summary,
  documentFilename,
  onRefreshSummary,
}) => {
  if (!summary) {
    return (
      <div className="glass-panel p-12 text-center text-slate-400 text-xs space-y-2">
        <FileText className="w-8 h-8 text-indigo-400 mx-auto" />
        <div className="font-semibold text-white">No Renewal Summary Generated</div>
        <p>Process a loss run in the workspace to generate a grounded executive summary.</p>
      </div>
    );
  }

  const isPassed = summary.verification_status === 'PASSED';

  return (
    <div className="space-y-6">
      {/* Header and Grounding Verification Status */}
      <div className="glass-panel p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <h1 className="text-lg font-bold text-white tracking-tight">Executive Renewal Summary Narrative</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Grounded AI synthesis verified token-by-token against the deterministic Computed Fact registry (BR-01).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className={`px-3 py-1.5 rounded-lg border flex items-center gap-2 text-xs font-bold ${
            isPassed
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
          }`}>
            {isPassed ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-amber-400" />}
            <span>{isPassed ? 'PASSED: 100% Fact-Grounded' : 'FLAGGED: Review Required'}</span>
          </div>

          <button onClick={onRefreshSummary} className="btn btn-secondary text-xs">
            Regenerate Summary
          </button>
        </div>
      </div>

      {/* Main Narrative Card */}
      <div className="glass-panel p-6 space-y-5">
        <div>
          <span className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider">Account History Analysis</span>
          <h2 className="text-base font-bold text-white mt-1">{documentFilename || 'Loss Run Overview'}</h2>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 p-4 rounded-xl text-xs leading-relaxed text-slate-200">
          {summary.executive_summary}
        </div>

        {/* Key Talking Points */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wide">Key Underwriting Talking Points:</h3>
          <ul className="space-y-2">
            {summary.key_talking_points.map((pt, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-300 bg-slate-900/40 p-2.5 rounded-lg border border-slate-800/80">
                <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Large Loss Narrative */}
        <div className="bg-indigo-950/20 border border-indigo-500/30 p-4 rounded-xl space-y-1 text-xs">
          <div className="font-bold text-indigo-300 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-indigo-400" />
            <span>Shock Loss &amp; Catastrophic Analysis (&gt; $50,000 threshold)</span>
          </div>
          <p className="text-slate-300 leading-relaxed pt-1">{summary.large_loss_narrative}</p>
        </div>

        {/* Cited Fact IDs Tags */}
        <div className="border-t border-slate-800 pt-4 space-y-2">
          <span className="text-[11px] text-slate-400 font-semibold flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-indigo-400" />
            <span>Mathematical Evidence Lineage ({summary.cited_fact_ids.length} Facts Cited):</span>
          </span>
          <div className="flex flex-wrap gap-2">
            {summary.cited_fact_ids.map((fid) => (
              <span key={fid} className="badge badge-info text-[10px] font-mono">
                {fid}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
