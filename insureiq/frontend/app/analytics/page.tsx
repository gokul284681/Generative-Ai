"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { API_BASE, apiFetch } from "@/services/api";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { CharacterAvatarRenderer } from "@/character-engine/CharacterAvatarRenderer";

interface AnalyticsData {
  kpis: {
    total_submissions: number;
    total_tiv: number;
    estimated_premium: number;
    documents_processed: number;
    extraction_confidence_pct: number;
    open_exceptions: number;
    agent_executions: number;
  };
  submissions_by_status: { status: string; count: number }[];
  tiv_by_lob: { line_of_business: string; tiv: number }[];
  sla_breakdown: { sla_status: string; count: number }[];
}

export default function AnalyticsPage() {
  const { data } = useQuery({
    queryKey: ["analytics-overview"],
    queryFn: () => apiFetch<AnalyticsData>("/analytics/overview"),
  });

  const maxTiv = Math.max(1, ...(data?.tiv_by_lob || []).map((i) => i.tiv));

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Enterprise Analytics & Management Reports"
        subtitle="Pink Panther & The Inspector deliver executive KPIs, portfolio exposure concentration, and SLA trend analysis."
        franchise="Pink Panther"
        characterName="Pink Panther"
        state="idle"
        rightSlot={
          <a
            href={`${API_BASE}/analytics/export/submissions.csv`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV Report
          </a>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-xs text-slate-400">Estimated Written Premium</div>
          <div className="mt-2 text-2xl font-bold text-rose-400">
            ${(data?.kpis.estimated_premium || 0).toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-xs text-slate-400">Portfolio Total Insured Value</div>
          <div className="mt-2 text-2xl font-bold">
            ${((data?.kpis.total_tiv || 0) / 1_000_000).toFixed(2)}M
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-xs text-slate-400">Mean OCR Field Confidence</div>
          <div className="mt-2 text-2xl font-bold text-emerald-400">
            {data?.kpis.extraction_confidence_pct || 0}%
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
          <CharacterAvatarRenderer characterName="The Inspector (Inspector Clouseau)" franchise="Pink Panther" state="searching" size="sm" />
          <div className="text-xs">
            <div className="font-bold">The Inspector Variance Check</div>
            <div className="text-slate-400">{data?.kpis.open_exceptions ?? 0} open audit exceptions</div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="text-sm font-bold">Exposure (TIV) by Line of Business</h2>
          <div className="mt-5 space-y-4">
            {(data?.tiv_by_lob || []).map((row) => (
              <div key={row.line_of_business} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium">{row.line_of_business}</span>
                  <span className="font-mono font-bold">${(row.tiv / 1_000_000).toFixed(2)}M</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-500 to-indigo-500"
                    style={{ width: `${Math.max(8, (row.tiv / maxTiv) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="text-sm font-bold">Submission Pipeline & SLA Distribution</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(data?.submissions_by_status || []).map((st) => (
              <div key={st.status} className="rounded-xl border border-slate-800 p-3 text-xs">
                <div className="capitalize text-slate-400">{st.status.replace(/_/g, " ")}</div>
                <div className="mt-1 text-xl font-bold">{st.count}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
