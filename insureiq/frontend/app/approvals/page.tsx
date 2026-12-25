"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";
import { ModuleHeader } from "@/components/layout/ModuleHeader";

interface Submission {
  id: string;
  submission_number: string;
  insured_name: string;
  status: string;
  open_exceptions: number;
  decisions: {
    id: string;
    decision: string;
    rationale: string;
    conditions: string;
    decided_by_name: string;
    created_at: string;
  }[];
}

export default function ApprovalsPage() {
  const qc = useQueryClient();
  const { user, triggerReaction } = useAppStore();
  const { data: subs } = useQuery({
    queryKey: ["submissions"],
    queryFn: () => apiFetch<Submission[]>("/submissions"),
  });

  const [subId, setSubId] = useState("sub_002");
  const [decision, setDecision] = useState("approved_to_quote");
  const [rationale, setRationale] = useState("");
  const [conditions, setConditions] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const decideMut = useMutation({
    mutationFn: () =>
      apiFetch("/underwriting/decide", {
        method: "POST",
        body: JSON.stringify({
          submission_id: subId,
          decision,
          rationale,
          conditions,
        }),
      }),
    onSuccess: () => {
      setError("");
      setSuccessMsg(`Human underwriting decision '${decision}' recorded and audited.`);
      setRationale("");
      setConditions("");
      qc.invalidateQueries({ queryKey: ["submissions"] });
      triggerReaction({
        event: "submission_milestone_reached",
        character: "Captain America (Steve Rogers)",
        franchise: "Marvel",
        state: "success",
        message: "Captain America confirmed human-authorized underwriting decision.",
      });
    },
    onError: (err) => {
      setSuccessMsg("");
      setError(err instanceof Error ? err.message : "Decision rejected by governance policy");
    },
  });

  const selectedSub = (subs || []).find((s) => s.id === subId);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <ModuleHeader
        title="Approval Centre & Human Governance"
        subtitle="Captain America upholds responsible human-only authority. High/critical QC exceptions block quote/bind until resolved."
        franchise="Marvel"
        characterName="Captain America (Steve Rogers)"
        state="assistance"
      />

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
        <div className="mb-4 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-400">
            <ShieldCheck className="h-4 w-4" /> Authorized Signer: {user?.full_name} ({user?.role})
          </span>
          {selectedSub && selectedSub.open_exceptions > 0 && (
            <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 font-semibold text-rose-400">
              {selectedSub.open_exceptions} Open Exception(s)
            </span>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Submission</label>
            <select
              value={subId}
              onChange={(e) => setSubId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              {(subs || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.submission_number} — {s.insured_name} ({s.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Human Underwriting Decision</label>
            <select
              value={decision}
              onChange={(e) => setDecision(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="approved_to_quote">Approved to Quote</option>
              <option value="referred">Refer to Senior Authority</option>
              <option value="declined">Decline Submission</option>
              <option value="bound">Bind Coverage (Human Sign-off)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Underwriting Rationale *</label>
            <textarea
              rows={3}
              value={rationale}
              onChange={(e) => setRationale(e.target.value)}
              placeholder="Document loss history assessment, fire protection adequacy, and pricing justification..."
              className="w-full rounded-xl border border-slate-300 bg-transparent p-3 text-xs dark:border-slate-700"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Subjectivities / Conditions</label>
            <input
              value={conditions}
              onChange={(e) => setConditions(e.target.value)}
              placeholder="e.g., Subject to annual NFPA-13 inspection certificate..."
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
            />
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-400">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-400">
            <CheckCircle2 className="h-4 w-4" /> {successMsg}
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <button
            disabled={!rationale || decideMut.isPending}
            onClick={() => decideMut.mutate()}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {decideMut.isPending ? "Recording..." : "Record Human Decision"}
          </button>
        </div>
      </div>

      {selectedSub && selectedSub.decisions.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
          <h3 className="text-sm font-bold">Decision History</h3>
          <div className="mt-3 space-y-2">
            {selectedSub.decisions.map((d) => (
              <div key={d.id} className="rounded-xl border border-slate-800 p-3 text-xs">
                <div className="flex justify-between font-bold">
                  <span className="capitalize text-indigo-400">{d.decision.replace(/_/g, " ")}</span>
                  <span className="text-slate-400">Signed by {d.decided_by_name}</span>
                </div>
                <p className="mt-1 text-slate-300">{d.rationale}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
