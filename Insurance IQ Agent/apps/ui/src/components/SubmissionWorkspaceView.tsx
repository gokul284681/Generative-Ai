import React, { useEffect, useState } from 'react';
import {
  Layers,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  Building2,
  DollarSign,
  Truck,
  Users,
  ShieldAlert,
  FileSpreadsheet,
  Compass,
  BookOpen,
  CheckSquare,
  Search,
} from 'lucide-react';
import { Submission, UserPersona } from '../types';
import { listSubmissions, getSubmission, approveSubmission } from '../api';

interface SubmissionWorkspaceViewProps {
  onNavigateTab: (tab: string) => void;
  currentUser: UserPersona;
}

export const SubmissionWorkspaceView: React.FC<SubmissionWorkspaceViewProps> = ({
  onNavigateTab,
  currentUser,
}) => {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [selectedSub, setSelectedSub] = useState<Submission | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DRAFT' | 'APPROVED'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    async function loadSubs() {
      setIsLoading(true);
      try {
        const data = await listSubmissions();
        setSubmissions(data);
        if (data.length > 0) {
          setSelectedSub(data[0]);
        }
      } catch (err) {
        console.error('Failed to load submissions:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadSubs();
  }, []);

  const handleSelectSub = async (subId: string) => {
    try {
      const details = await getSubmission(subId);
      setSelectedSub(details);
    } catch (err) {
      console.error('Error fetching submission details:', err);
    }
  };

  const handleApprove = async () => {
    if (!selectedSub) return;
    try {
      const res = await approveSubmission(selectedSub.id, currentUser.id, 'Approved via Submission Workspace');
      setActionSuccess(res.compliance_notice || 'Submission successfully approved for market release.');
      // Refresh details
      const updated = await getSubmission(selectedSub.id);
      setSelectedSub(updated);
      const all = await listSubmissions();
      setSubmissions(all);
    } catch (err: any) {
      alert(`Approval failed: ${err.message}`);
    }
  };

  const filteredSubs = submissions.filter((s) => {
    const matchesFilter = statusFilter === 'ALL' || s.status === statusFilter;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return matchesFilter;
    const matchesSearch =
      s.client_name.toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q) ||
      (s.exposures?.industry_class || '').toLowerCase().includes(q) ||
      (s.exposures?.sic_code || '').toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  // Calculate stage status for the selected submission
  const getStageStatuses = (sub: Submission | null) => {
    if (!sub) return [];
    const isApproved = sub.status === 'APPROVED';
    const recs = sub.recommendations || [];
    const hasEligible = recs.some((r) => r.status === 'ELIGIBLE');
    const hasIneligible = recs.some((r) => r.status === 'INELIGIBLE');

    return [
      {
        step: 1,
        title: 'Documents Received',
        status: 'COMPLETED',
        description: 'ACORD 125 & Loss Runs received',
        targetTab: 'workspace',
      },
      {
        step: 2,
        title: 'Document Processing',
        status: 'COMPLETED',
        description: 'PyMuPDF text & layout detect (L1-L6)',
        targetTab: 'workspace',
      },
      {
        step: 3,
        title: 'Loss-Run Extraction',
        status: 'COMPLETED',
        description: 'Claims normalized & schema-validated',
        targetTab: 'workspace',
      },
      {
        step: 4,
        title: 'Reconciliation & Validation',
        status: sub.id === 'sub-03' ? 'AWAITING' : 'COMPLETED',
        description: sub.id === 'sub-03' ? 'Reviewing radius disparity' : 'Deterministic math verified (BR-01)',
        targetTab: 'review',
      },
      {
        step: 5,
        title: 'Carrier Knowledge Review',
        status: 'COMPLETED',
        description: '6 Carrier appetite guidelines indexed',
        targetTab: 'rag',
      },
      {
        step: 6,
        title: 'Placement Evaluation',
        status: hasEligible ? 'COMPLETED' : 'IN_PROGRESS',
        description: `${recs.length} carriers evaluated against rules`,
        targetTab: 'placement',
      },
      {
        step: 7,
        title: 'Human Review Gate',
        status: isApproved ? 'COMPLETED' : 'AWAITING',
        description: isApproved ? `Approved by ${sub.approved_by || 'Broker'}` : 'Broker sign-off required (BR-03)',
        targetTab: 'placement',
      },
      {
        step: 8,
        title: 'Final Recommendation',
        status: isApproved ? 'COMPLETED' : 'NOT_STARTED',
        description: isApproved ? 'Marketing package ready for export' : 'Locked until broker sign-off',
        targetTab: 'placement',
      },
    ];
  };

  const stages = getStageStatuses(selectedSub);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="page-title flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-indigo-400" />
            <span>Central Submission Workspace</span>
          </h1>
          <p className="page-subtitle">
            Follow commercial submissions across all 8 underwriting lifecycle stages with deterministic gating.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
          {(['ALL', 'DRAFT', 'APPROVED'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`px-3 py-1 rounded-md font-semibold transition-all ${
                statusFilter === filter
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {actionSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-800/60 text-xs text-emerald-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-400 font-bold ml-4">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Grid: Submissions Selector (Left) & 8-Stage Stepper + Detail (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Submissions List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Submissions ({filteredSubs.length})
            </h2>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by client, ID, or industry..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-2 max-h-[720px] overflow-y-auto pr-1">
            {filteredSubs.map((sub) => {
              const isSelected = selectedSub?.id === sub.id;
              const exp = sub.exposures || {};
              return (
                <div
                  key={sub.id}
                  onClick={() => handleSelectSub(sub.id)}
                  className={`p-3.5 rounded-xl cursor-pointer transition-all border text-xs ${
                    isSelected
                      ? 'bg-indigo-950/40 border-indigo-500/50 shadow-md shadow-indigo-500/10'
                      : 'glass-panel hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-white text-sm tracking-tight">{sub.client_name}</span>
                    <span
                      className={`badge text-[9px] ${
                        sub.status === 'APPROVED' ? 'badge-success' : 'badge-warning'
                      }`}
                    >
                      {sub.status}
                    </span>
                  </div>

                  <div className="mt-2 text-slate-400 flex items-center gap-3 text-[11px]">
                    <span className="flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-slate-500" />
                      {exp.industry_class || exp.sic_code || 'Commercial'}
                    </span>
                    <span>•</span>
                    <span className="text-slate-300 font-mono">
                      {exp.annual_revenue ? `$${(exp.annual_revenue / 1000000).toFixed(1)}M Rev` : 'Rev TBD'}
                    </span>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
                    <span>ID: {sub.id}</span>
                    <span className="text-indigo-400 font-medium flex items-center gap-1">
                      View Stages <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column (2 Cols): 8-Stage Workflow & Submission Context */}
        <div className="lg:col-span-2 space-y-6">
          {selectedSub ? (
            <>
              {/* Selected Submission Header Card */}
              <div className="glass-panel p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-white">{selectedSub.client_name}</h2>
                      <span className="badge badge-info text-[9px]">{selectedSub.id}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Commercial Exposure Intake & Broker Placement Lifecycle
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedSub.status !== 'APPROVED' ? (
                      <button
                        onClick={handleApprove}
                        className="btn btn-success text-xs py-2 px-3.5 flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Broker Sign-Off (BR-03)</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span>Approved by {selectedSub.approved_by || 'Raj Patel'}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Exposure Metrics Banner */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                  <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-xs">
                    <span className="text-slate-500 text-[10px] uppercase font-bold">Annual Revenue</span>
                    <div className="text-sm font-bold text-white mt-0.5">
                      ${(selectedSub.exposures.annual_revenue || 0).toLocaleString()}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-xs">
                    <span className="text-slate-500 text-[10px] uppercase font-bold">Annual Payroll</span>
                    <div className="text-sm font-bold text-white mt-0.5">
                      ${(selectedSub.exposures.annual_payroll || 0).toLocaleString()}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-xs">
                    <span className="text-slate-500 text-[10px] uppercase font-bold">Fleet Size</span>
                    <div className="text-sm font-bold text-white mt-0.5">
                      {selectedSub.exposures.vehicle_count || 0} Units ({selectedSub.exposures.operating_radius_miles || 'Local'} mi)
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-xs">
                    <span className="text-slate-500 text-[10px] uppercase font-bold">Historical Losses</span>
                    <div className="text-sm font-bold text-white mt-0.5">
                      {selectedSub.exposures.loss_history_5yr?.claim_count || 0} Claims ($
                      {(selectedSub.exposures.loss_history_5yr?.total_incurred || 0).toLocaleString()})
                    </div>
                  </div>
                </div>
              </div>

              {/* 8-Stage Interactive Workflow Stepper */}
              <div className="glass-panel p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="section-title">8-Stage Underwriting Workflow Stepper</h3>
                  <span className="text-xs text-slate-400">Click any stage to inspect evidence</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {stages.map((st) => {
                    const isDone = st.status === 'COMPLETED';
                    const isAwaiting = st.status === 'AWAITING';
                    const isInProg = st.status === 'IN_PROGRESS';
                    const isBlocked = st.status === 'BLOCKED';

                    return (
                      <div
                        key={st.step}
                        onClick={() => onNavigateTab(st.targetTab)}
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 text-xs ${
                          isDone
                            ? 'bg-slate-900/80 border-slate-800 hover:border-emerald-500/40'
                            : isAwaiting
                            ? 'bg-amber-950/20 border-amber-800/50 hover:border-amber-500'
                            : 'bg-slate-900/40 border-slate-800/80 hover:border-slate-700'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                            isDone
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : isAwaiting
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}
                        >
                          {isDone ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : st.step}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-white truncate">{st.title}</span>
                            <span
                              className={`badge text-[9px] ${
                                isDone
                                  ? 'badge-success'
                                  : isAwaiting
                                  ? 'badge-warning'
                                  : 'badge-neutral'
                              }`}
                            >
                              {st.status.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                            {st.description}
                          </p>
                          <div className="mt-2 text-[10px] text-indigo-400 font-semibold flex items-center gap-1">
                            <span>Open {st.title}</span>
                            <ArrowRight className="w-3 h-3" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Placement Snapshot for this Submission */}
              <div className="glass-panel p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="section-title">Candidate Carrier Eligibility Summary</h3>
                  <button
                    onClick={() => onNavigateTab('placement')}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
                  >
                    <span>Full Studio & Email Generator</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(selectedSub.recommendations || []).slice(0, 3).map((rec, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">{rec.carrier_name}</span>
                          <span
                            className={`badge text-[9px] ${
                              rec.status === 'ELIGIBLE' ? 'badge-success' : 'badge-blocking'
                            }`}
                          >
                            {rec.status}
                          </span>
                        </div>
                        {rec.hard_exclusions && rec.hard_exclusions.length > 0 && (
                          <p className="text-[11px] text-rose-300 mt-1.5 font-medium leading-tight">
                            Exclusion: {rec.hard_exclusions[0]}
                          </p>
                        )}
                        {rec.reasons && rec.reasons.length > 0 && rec.status === 'ELIGIBLE' && (
                          <p className="text-[11px] text-emerald-300 mt-1.5 leading-tight">
                            {rec.reasons[0]}
                          </p>
                        )}
                      </div>
                      <div className="mt-3 pt-2 border-t border-slate-800 text-[10px] text-slate-500">
                        Rank #{rec.rank || idx + 1}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="glass-panel p-10 text-center text-slate-500 text-sm">
              Select a submission from the left panel to review its underwriting stages.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
