import React, { useState, useEffect } from 'react';
import {
  Compass,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Building,
  DollarSign,
  Truck,
  Shield,
  FileCheck,
  Send,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  Lock,
} from 'lucide-react';
import { Submission, CarrierRecommendation, UserPersona } from '../types';
import { listSubmissions, generatePlacementRecommendations, approveSubmission } from '../api';

interface PlacementViewProps {
  currentUser: UserPersona;
}

export const PlacementView: React.FC<PlacementViewProps> = ({ currentUser }) => {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [selectedSub, setSelectedSub] = useState<Submission | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isMatching, setIsMatching] = useState<boolean>(false);
  const [isApproving, setIsApproving] = useState<boolean>(false);
  const [approvalNotes, setApprovalNotes] = useState<string>('');
  const [approvalSuccessMsg, setApprovalSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSubmissionsList();
  }, []);

  const loadSubmissionsList = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listSubmissions();
      setSubmissions(data);
      if (data.length > 0 && !selectedSub) {
        setSelectedSub(data[0]);
      }
    } catch (err: any) {
      setError(err.message || 'Failed loading submissions');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSubmission = (sub: Submission) => {
    setSelectedSub(sub);
    setApprovalSuccessMsg(null);
    setApprovalNotes('');
  };

  const handleRunMatching = async () => {
    if (!selectedSub) return;
    setIsMatching(true);
    setError(null);
    try {
      const recs = await generatePlacementRecommendations(selectedSub.id);
      setSelectedSub({
        ...selectedSub,
        recommendations: recs,
      });
      // Also update in list
      setSubmissions((prev) =>
        prev.map((s) => (s.id === selectedSub.id ? { ...s, recommendations: recs } : s))
      );
    } catch (err: any) {
      setError(err.message || 'Error generating recommendations');
    } finally {
      setIsMatching(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedSub) return;
    setIsApproving(true);
    setError(null);
    try {
      const res = await approveSubmission(selectedSub.id, currentUser.id, approvalNotes);
      setSelectedSub({
        ...selectedSub,
        status: 'APPROVED',
        approved_by: currentUser.name,
        approved_at: res.approved_at,
      });
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === selectedSub.id
            ? { ...s, status: 'APPROVED', approved_by: currentUser.name, approved_at: res.approved_at }
            : s
        )
      );
      setApprovalSuccessMsg(res.compliance_notice);
    } catch (err: any) {
      setError(err.message || 'Approval action failed');
    } finally {
      setIsApproving(false);
    }
  };

  const exposures = selectedSub?.exposures || {};
  const recommendations = selectedSub?.recommendations || [];
  const eligibleCount = recommendations.filter((r) => r.status === 'ELIGIBLE').length;
  const ineligibleCount = recommendations.filter((r) => r.status === 'INELIGIBLE').length;
  const insufficientCount = recommendations.filter((r) => r.status === 'INSUFFICIENT_INFO').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <Compass className="w-5 h-5 text-indigo-400" />
              Carrier Placement & Appetite Matcher
            </h1>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              BR-03 Compliant
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Deterministic eligibility matching against approved carrier appetite. Hard exclusions are non-negotiable. No autonomous binding or external emails.
          </p>
        </div>

        {selectedSub && (
          <div className="flex items-center gap-3">
            <span
              className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded border ${
                selectedSub.status === 'APPROVED'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}
            >
              Status: {selectedSub.status}
            </span>

            <button
              onClick={handleRunMatching}
              disabled={isMatching}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 transition-all shadow-md shadow-indigo-600/20"
            >
              {isMatching ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Matching...</span>
                </>
              ) : (
                <>
                  <Compass className="w-3.5 h-3.5" />
                  <span>Run Eligibility Matcher</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Main Layout: Submissions Sidebar + Active Review View */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Submissions List Sidebar */}
        <div className="lg:col-span-1 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-300 px-1">
            <span>Client Submissions ({submissions.length})</span>
            <span className="text-[10px] text-slate-500 font-normal">Synthetic Demo</span>
          </div>

          <div className="space-y-2 max-h-[700px] overflow-y-auto pr-1">
            {isLoading ? (
              <div className="text-slate-500 text-xs py-8 text-center">Loading submissions...</div>
            ) : (
              submissions.map((sub) => {
                const isSelected = selectedSub?.id === sub.id;
                return (
                  <button
                    key={sub.id}
                    onClick={() => handleSelectSubmission(sub)}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex flex-col gap-1.5 ${
                      isSelected
                        ? 'bg-indigo-600/20 border-indigo-500/50 text-white shadow-md'
                        : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-400">
                        {sub.id.toUpperCase()}
                      </span>
                      <span
                        className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded border ${
                          sub.status === 'APPROVED'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        }`}
                      >
                        {sub.status}
                      </span>
                    </div>
                    <div className="text-xs font-semibold line-clamp-1">{sub.client_name}</div>
                    <div className="text-[11px] text-slate-400 line-clamp-1">
                      {sub.exposures?.industry || 'Commercial Risk'}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Selected Submission Content */}
        <div className="lg:col-span-3 space-y-6">
          {selectedSub ? (
            <>
              {/* Exposure Overview Card */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 shadow-xl backdrop-blur-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Building className="w-5 h-5 text-indigo-400" />
                    <div>
                      <h2 className="text-sm font-bold text-white">{selectedSub.client_name}</h2>
                      <p className="text-[11px] text-slate-400">
                        Submission ID: <code className="text-indigo-300">{selectedSub.id.toUpperCase()}</code> • Industry: {exposures.industry}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-[11px] px-2.5 py-1 rounded bg-slate-950 text-slate-300 border border-slate-800">
                      SIC: {exposures.sic_code || 'N/A'}
                    </span>
                    <span className="text-[11px] px-2.5 py-1 rounded bg-slate-950 text-slate-300 border border-slate-800">
                      NAICS: {exposures.naics_code || 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-slate-300 bg-slate-950 p-3 rounded-lg border border-slate-800/80 leading-relaxed">
                  <strong>Operations:</strong> {exposures.operations_description}
                </div>

                {/* Exposure KPI Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Annual Revenue</span>
                    <div className="text-sm font-bold text-white mt-1">
                      ${Number(exposures.annual_revenue || 0).toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Fleet Units</span>
                    <div className="text-sm font-bold text-white mt-1 flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-indigo-400" />
                      {exposures.vehicle_fleet_size || 0} Power Units
                    </div>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Employees</span>
                    <div className="text-sm font-bold text-white mt-1">
                      {exposures.employee_count || 'N/A'} Staff
                    </div>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">5-Yr Loss Record</span>
                    <div className="text-sm font-bold text-white mt-1">
                      {exposures.prior_5yr_losses_count || 0} claims (${Number(exposures.prior_5yr_losses_total || 0).toLocaleString()})
                    </div>
                  </div>
                </div>

                {/* Requested Lines */}
                {exposures.requested_lines && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400 font-semibold text-[11px]">Requested Coverage:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {exposures.requested_lines.map((line: string, idx: number) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-[11px] font-medium"
                        >
                          {line}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Tally Bar */}
              <div className="flex items-center justify-between bg-slate-900/40 border border-slate-800 px-4 py-3 rounded-xl text-xs">
                <span className="font-semibold text-slate-300">Carrier Eligibility Decisions:</span>
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1 text-emerald-400 font-bold">
                    <CheckCircle className="w-4 h-4" /> {eligibleCount} Eligible
                  </span>
                  <span className="flex items-center gap-1 text-amber-400 font-bold">
                    <AlertTriangle className="w-4 h-4" /> {insufficientCount} Needs Review
                  </span>
                  <span className="flex items-center gap-1 text-rose-400 font-bold">
                    <XCircle className="w-4 h-4" /> {ineligibleCount} Ineligible
                  </span>
                </div>
              </div>

              {/* Carrier Recommendations List */}
              <div className="space-y-4">
                {recommendations.map((rec) => {
                  const isEligible = rec.status === 'ELIGIBLE';
                  const isInsufficient = rec.status === 'INSUFFICIENT_INFO';

                  return (
                    <div
                      key={rec.carrier_name}
                      className={`rounded-xl border p-4 space-y-3 transition-all ${
                        isEligible
                          ? 'bg-slate-900/70 border-emerald-500/40'
                          : isInsufficient
                          ? 'bg-slate-900/70 border-amber-500/40'
                          : 'bg-slate-900/40 border-slate-800 opacity-80'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                        <div className="flex items-center gap-2.5">
                          {isEligible && (
                            <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center justify-center text-xs font-bold">
                              #{rec.rank}
                            </span>
                          )}
                          <span className="text-sm font-bold text-white">{rec.carrier_name}</span>
                        </div>

                        <div className="flex items-center gap-3">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                              isEligible
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                : isInsufficient
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                            }`}
                          >
                            {rec.status.replace('_', ' ')}
                          </span>
                          <span className="text-xs text-slate-400">
                            Fit: <strong className="text-white">{Math.round(rec.match_score * 100)}%</strong>
                          </span>
                        </div>
                      </div>

                      {/* Hard Exclusions (Red Alert) */}
                      {rec.hard_exclusions && rec.hard_exclusions.length > 0 && (
                        <div className="bg-rose-950/30 border border-rose-800/50 rounded-lg p-3 space-y-1 text-xs text-rose-300">
                          <div className="font-bold flex items-center gap-1.5 text-rose-400">
                            <Lock className="w-3.5 h-3.5" />
                            Deterministic Hard Exclusion Triggered (LLM Cannot Override):
                          </div>
                          <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                            {rec.hard_exclusions.map((he, hIdx) => (
                              <li key={hIdx}>{he}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Missing Information (Yellow Alert) */}
                      {rec.missing_information && rec.missing_information.length > 0 && (
                        <div className="bg-amber-950/30 border border-amber-800/50 rounded-lg p-3 space-y-1 text-xs text-amber-300">
                          <div className="font-bold flex items-center gap-1.5 text-amber-400">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Required Information for Underwriting:
                          </div>
                          <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                            {rec.missing_information.map((mi, mIdx) => (
                              <li key={mIdx}>{mi}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Positive Underwriting Reasons */}
                      {rec.reasons && rec.reasons.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Underwriting Rationale:
                          </span>
                          <ul className="space-y-1">
                            {rec.reasons.map((r, rIdx) => (
                              <li key={rIdx} className="text-xs text-slate-300 flex items-start gap-1.5">
                                <span className="text-emerald-400 font-bold">✓</span>
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Citations */}
                      {rec.citations && rec.citations.length > 0 && (
                        <div className="pt-2 border-t border-slate-800/60 flex items-center gap-2 text-[10px] text-slate-400">
                          <ExternalLink className="w-3 h-3 text-indigo-400" />
                          <span>Appetite Guide Source:</span>
                          <span className="text-indigo-300 font-medium">
                            {rec.citations[0].guide_title} ({rec.citations[0].section})
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Human Broker Review & Approval Gate (BR-03) */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 shadow-xl backdrop-blur-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <FileCheck className="w-5 h-5 text-indigo-400" />
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                        Human Broker Approval Gate (BR-03 / BR-02)
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Human in the loop required. Agents draft packages but cannot autonomously submit or bind coverage.
                      </p>
                    </div>
                  </div>
                  {selectedSub.approved_by && (
                    <div className="text-right text-[11px] text-emerald-400 font-semibold">
                      Approved by {selectedSub.approved_by} on {new Date(selectedSub.approved_at || '').toLocaleDateString()}
                    </div>
                  )}
                </div>

                {approvalSuccessMsg && (
                  <div className="p-3 bg-emerald-950/40 border border-emerald-800/50 rounded-lg text-xs text-emerald-300 flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5" />
                    <div>{approvalSuccessMsg}</div>
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-[11px] font-semibold text-slate-400">
                    Broker Underwriting Notes & Marketing Strategy:
                  </label>
                  <textarea
                    value={approvalNotes}
                    onChange={(e) => setApprovalNotes(e.target.value)}
                    placeholder="Enter submission notes (e.g. Target Northwind for package, Pinecrest for auto fleet)..."
                    rows={2}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="text-[10px] text-slate-500 max-w-md">
                    * Policy Rule BR-03: No autonomous external action. Binders and carrier transmissions require authorized human signature.
                  </div>

                  <button
                    onClick={handleApprove}
                    disabled={isApproving || selectedSub.status === 'APPROVED'}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold transition-all shadow-md ${
                      selectedSub.status === 'APPROVED'
                        ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
                    }`}
                  >
                    {isApproving ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        <span>Registering Approval...</span>
                      </>
                    ) : selectedSub.status === 'APPROVED' ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-400" />
                        <span>Proposal Package Approved</span>
                      </>
                    ) : (
                      <>
                        <FileCheck className="w-4 h-4" />
                        <span>Approve Proposal Package</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-20 text-slate-500 text-xs">
              Select a client submission to view exposure details and carrier recommendations.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
