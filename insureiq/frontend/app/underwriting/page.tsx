"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/services/api";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { CharacterAvatarRenderer } from "@/character-engine/CharacterAvatarRenderer";

interface SubmissionLite {
  id: string;
  submission_number: string;
  insured_name: string;
}

interface BriefResponse {
  submission: {
    id: string;
    submission_number: string;
    insured_name: string;
    insured_industry: string;
    line_of_business: string;
    tiv_amount: number;
    requested_limit: number;
    premium_estimate: number;
    risk_score: number;
    status: string;
    ai_summary: string;
  };
  advisory_only_notice: string;
  risk_observations: {
    dimension: string;
    character: string;
    signal: string;
    detail: string;
  }[];
  open_exceptions_count: number;
}

export default function UnderwritingPage() {
  const { data: subs } = useQuery({
    queryKey: ["submissions"],
    queryFn: () => apiFetch<SubmissionLite[]>("/submissions"),
  });

  const [subId, setSubId] = useState("sub_001");
  const { data: brief } = useQuery({
    queryKey: ["underwriting-brief", subId],
    queryFn: () => apiFetch<BriefResponse>(`/underwriting/workspace/${subId}`),
    enabled: Boolean(subId),
  });

  const marvelSpecialists = [
    { name: "Doctor Strange (Stephen Strange)", role: "Risk Assessment & Scenarios" },
    { name: "Black Panther (T'Challa)", role: "Strategic Risk Intelligence" },
    { name: "Spider-Man (Peter Parker)", role: "Evidence Exploration" },
    { name: "Hulk (Bruce Banner)", role: "Complex Exposure Stress Test" },
    { name: "Thor", role: "Executive Portfolio Insights" },
  ];

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Underwriting Intelligence Workspace"
        subtitle="Iron Man, Doctor Strange, Black Panther, Spider-Man, Hulk & Thor provide analytical assistance — humans make all binding decisions."
        franchise="Marvel"
        characterName="Iron Man (Tony Stark)"
        state="thinking"
        rightSlot={
          <select
            value={subId}
            onChange={(e) => setSubId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
          >
            {(subs || []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.submission_number} — {s.insured_name}
              </option>
            ))}
          </select>
        }
      />

      {/* Non-Negotiable Governance Banner */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-indigo-500/40 bg-indigo-500/10 p-4 text-xs">
        <div className="flex items-center gap-2.5 text-indigo-300">
          <ShieldCheck className="h-5 w-5 shrink-0 text-indigo-400" />
          <span>
            <strong>AI Governance Lock:</strong>{" "}
            {brief?.advisory_only_notice ||
              "AI never autonomously approves, declines, or binds commercial insurance."}
          </span>
        </div>
        <Link
          href={`/approvals?sub=${subId}`}
          className="shrink-0 rounded-xl bg-indigo-600 px-3.5 py-2 font-semibold text-white hover:bg-indigo-500"
        >
          Proceed to Human Approval Centre →
        </Link>
      </div>

      {brief && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-xs font-bold text-indigo-400">
                    {brief.submission.submission_number}
                  </div>
                  <h2 className="text-lg font-bold">{brief.submission.insured_name}</h2>
                  <p className="text-xs text-slate-500">
                    {brief.submission.insured_industry} • {brief.submission.line_of_business}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-400">Advisory Risk Score</div>
                  <div className="text-2xl font-black text-indigo-400">
                    {brief.submission.risk_score}/100
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-slate-100/80 p-3 text-xs dark:bg-slate-950">
                <div>
                  <div className="text-slate-400">Total Insured Value</div>
                  <div className="font-bold">${brief.submission.tiv_amount.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-slate-400">Requested Limit</div>
                  <div className="font-bold">${brief.submission.requested_limit.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-slate-400">Est. Premium</div>
                  <div className="font-bold">${brief.submission.premium_estimate.toLocaleString()}</div>
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {brief.submission.ai_summary}
              </p>
            </div>

            <div className="space-y-3">
              {brief.risk_observations.map((obs) => (
                <div
                  key={obs.dimension}
                  className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70"
                >
                  <CharacterAvatarRenderer
                    characterName={obs.character}
                    franchise="Marvel"
                    state={obs.signal === "warning" ? "warning" : "success"}
                    size="sm"
                  />
                  <div className="text-xs">
                    <div className="flex items-center gap-2 font-bold">
                      <span>{obs.dimension}</span>
                      {obs.signal === "warning" && (
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                      )}
                    </div>
                    <p className="mt-1 text-slate-500 dark:text-slate-300">{obs.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
            <h3 className="text-sm font-bold">Marvel Underwriting Advisory Panel</h3>
            <p className="text-xs text-slate-500">
              Each specialist frames a distinct risk lens for human judgment.
            </p>
            <div className="space-y-2.5 pt-2">
              {marvelSpecialists.map((sp) => (
                <div
                  key={sp.name}
                  className="flex items-center gap-3 rounded-xl border border-slate-200/70 p-2.5 dark:border-slate-800"
                >
                  <CharacterAvatarRenderer
                    characterName={sp.name}
                    franchise="Marvel"
                    state="idle"
                    size="sm"
                  />
                  <div className="text-xs">
                    <div className="font-semibold">{sp.name}</div>
                    <div className="text-[11px] text-slate-400">{sp.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
