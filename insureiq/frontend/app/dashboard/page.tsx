"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  FileText,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { apiFetch } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { ThreeCharacterOrb } from "@/character-engine/ThreeCharacterOrb";

interface OverviewResponse {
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
  sla_breakdown: { sla_status: string; count: number }[];
}

interface SubmissionItem {
  id: string;
  submission_number: string;
  insured_name: string;
  line_of_business: string;
  tiv_amount: number;
  status: string;
  sla_status: string;
  risk_score: number;
}

export default function DashboardPage() {
  const { user, token, reducedMotion } = useAppStore();

  const { data: overview } = useQuery({
    queryKey: ["analytics-overview", Boolean(token)],
    queryFn: () => apiFetch<OverviewResponse>("/analytics/overview"),
    enabled: Boolean(token),
  });

  const { data: submissions } = useQuery({
    queryKey: ["submissions", Boolean(token)],
    queryFn: () => apiFetch<SubmissionItem[]>("/submissions"),
    enabled: Boolean(token),
  });

  const kpis = overview?.kpis;

  return (
    <div className="space-y-6">
      <ModuleHeader
        title={`Welcome back, ${user?.full_name || "Underwriter"}`}
        subtitle="Unified InsureIQ Command Dashboard — commercial submissions, document OCR, QC exceptions, and AI orchestration in one workspace."
        franchise="Mickey Mouse and Friends"
        characterName="Mickey Mouse"
        state="welcome"
        rightSlot={
          <>
            <Link
              href="/submissions/create"
              className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              + New Submission
            </Link>
            <Link
              href="/documents/processing"
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Document Workspace
            </Link>
          </>
        }
      />

      {/* Top KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active Portfolio TIV</span>
            <TrendingUp className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">
            ${((kpis?.total_tiv || 0) / 1_000_000).toFixed(1)}M
          </div>
          <div className="mt-1 text-xs text-emerald-500">
            {kpis?.total_submissions || 0} active commercial submissions
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>OCR Extraction Confidence</span>
            <FileText className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">
            {kpis?.extraction_confidence_pct || 0}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {kpis?.documents_processed || 0} indexed documents (Tom & Jerry)
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Open QC Exceptions</span>
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">{kpis?.open_exceptions ?? 0}</div>
          <div className="mt-1 text-xs text-rose-500">
            Flagged for Jackie & Jade Chan review
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Omnitrix AI Executions</span>
            <Bot className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">{kpis?.agent_executions || 0}</div>
          <div className="mt-1 text-xs text-emerald-500">
            100% human-governed advisory runs
          </div>
        </div>
      </div>

      {/* Main Split: Submission Queue + Selective 3D Universe Stage */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold">Priority Commercial Submissions</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Guided by Sinbad & Marina lifecycle tracking
              </p>
            </div>
            <Link
              href="/submissions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-500 hover:underline"
            >
              View All <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 font-semibold">Submission</th>
                  <th className="pb-2.5 font-semibold">Named Insured</th>
                  <th className="pb-2.5 font-semibold">TIV</th>
                  <th className="pb-2.5 font-semibold">Status</th>
                  <th className="pb-2.5 font-semibold">SLA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {(submissions || []).map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 font-mono font-semibold text-indigo-500">
                      <Link href={`/underwriting?sub=${s.id}`}>{s.submission_number}</Link>
                    </td>
                    <td className="py-3">
                      <div className="font-medium">{s.insured_name}</div>
                      <div className="text-[11px] text-slate-500">{s.line_of_business}</div>
                    </td>
                    <td className="py-3 font-medium">
                      ${(s.tiv_amount / 1_000_000).toFixed(2)}M
                    </td>
                    <td className="py-3">
                      <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[11px] font-medium capitalize dark:bg-slate-800">
                        {s.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          s.sla_status === "breached"
                            ? "bg-rose-500/15 text-rose-500"
                            : s.sla_status === "at_risk"
                            ? "bg-amber-500/15 text-amber-500"
                            : "bg-emerald-500/15 text-emerald-500"
                        }`}
                      >
                        {s.sla_status.replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Unified Universe Hub Card with Selective 3D */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Nine-Universe Experience Hub</h2>
              <ShieldCheck className="h-4 w-4 text-indigo-500" />
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              One shared platform. Characters shift automatically per module and event.
            </p>

            <div className="my-4 flex items-center gap-4">
              <ThreeCharacterOrb
                accentHex="#6366f1"
                state="idle"
                reducedMotion={reducedMotion}
                label="InsureIQ Core"
              />
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-500">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  331 Characters Indexed
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  • Tom & Jerry: Documents<br />
                  • Ben 10: AI Agents<br />
                  • Jackie Chan: Quality Control<br />
                  • Marvel: Underwriting
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <Link
              href="/ai-agents"
              className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 font-semibold text-emerald-500 hover:bg-emerald-500/20"
            >
              Ben 10 AI Centre →
            </Link>
            <Link
              href="/assistant"
              className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-2.5 font-semibold text-cyan-400 hover:bg-cyan-500/20"
            >
              Genie RAG Chat →
            </Link>
            <Link
              href="/quality-control"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 font-semibold text-rose-400 hover:bg-rose-500/20"
            >
              Jackie QC Queue →
            </Link>
            <Link
              href="/characters"
              className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-2.5 font-semibold text-indigo-400 hover:bg-indigo-500/20"
            >
              Character Gallery →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
