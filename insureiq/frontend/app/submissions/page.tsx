"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Clock, Compass, FileText, ShieldAlert } from "lucide-react";
import { apiFetch } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";
import { ModuleHeader } from "@/components/layout/ModuleHeader";

interface Submission {
  id: string;
  submission_number: string;
  insured_name: string;
  insured_industry: string;
  broker_name: string;
  broker_agency: string;
  line_of_business: string;
  effective_date: string;
  expiration_date: string;
  tiv_amount: number;
  requested_limit: number;
  premium_estimate: number;
  status: string;
  stage: string;
  assigned_owner: string;
  sla_status: string;
  risk_score: number;
  document_count: number;
  open_exceptions: number;
}

const STAGES = [
  { status: "intake", stage: "Document Intake & Triage" },
  { status: "qc_review", stage: "Quality Control & Evidence Audit" },
  { status: "underwriting", stage: "Underwriting Review" },
];

export default function SubmissionsPage() {
  const qc = useQueryClient();
  const { triggerReaction } = useAppStore();
  const [filter, setFilter] = useState("all");

  const { data: submissions, isLoading } = useQuery({
    queryKey: ["submissions", filter],
    queryFn: () =>
      apiFetch<Submission[]>(
        `/submissions${filter !== "all" ? `?status_filter=${filter}` : ""}`
      ),
  });

  const advanceMutation = useMutation({
    mutationFn: ({ id, status, stage }: { id: string; status: string; stage: string }) =>
      apiFetch(`/submissions/${id}/stage`, {
        method: "PATCH",
        body: JSON.stringify({ status, stage }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["submissions"] });
      triggerReaction({
        event: "submission_milestone_reached",
        character: "Sinbad",
        franchise: "Sinbad: Legend of the Seven Seas",
        state: "celebration",
        message: "Sinbad & Marina advanced the submission voyage to the next milestone.",
      });
    },
  });

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Submission Management & Journey"
        subtitle="End-to-end commercial submission lifecycle guided by Sinbad, Marina, and Proteus SLA oversight."
        franchise="Sinbad: Legend of the Seven Seas"
        characterName="Sinbad"
        state="idle"
        rightSlot={
          <Link
            href="/submissions/create"
            className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
          >
            + Create Submission
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {["all", "intake", "qc_review", "underwriting", "approved_to_quote", "bound"].map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium capitalize transition ${
              filter === st
                ? "bg-sky-600 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {st.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-slate-800 p-8 text-center text-xs text-slate-400">
          Loading submissions...
        </div>
      ) : (
        <div className="grid gap-4">
          {(submissions || []).map((s) => (
            <div
              key={s.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-sky-500">
                      {s.submission_number}
                    </span>
                    <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-semibold capitalize dark:bg-slate-800">
                      {s.status.replace(/_/g, " ")}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        s.sla_status === "breached"
                          ? "bg-rose-500/15 text-rose-500"
                          : s.sla_status === "at_risk"
                          ? "bg-amber-500/15 text-amber-500"
                          : "bg-emerald-500/15 text-emerald-500"
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      SLA: {s.sla_status.replace("_", " ")}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-base font-bold">{s.insured_name}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {s.line_of_business} • Broker: {s.broker_name} ({s.broker_agency}) • Term:{" "}
                    {s.effective_date} → {s.expiration_date}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <div>
                    <div className="text-slate-400">TIV</div>
                    <div className="font-bold">${(s.tiv_amount / 1_000_000).toFixed(2)}M</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Docs</div>
                    <div className="flex items-center gap-1 font-bold">
                      <FileText className="h-3.5 w-3.5 text-amber-500" />
                      {s.document_count}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Exceptions</div>
                    <div className="flex items-center gap-1 font-bold text-rose-500">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {s.open_exceptions}
                    </div>
                  </div>
                  <Link
                    href={`/documents/processing?sub=${s.id}`}
                    className="rounded-xl border border-slate-300 px-3 py-1.5 font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    Inspect Docs
                  </Link>
                  <Link
                    href={`/underwriting?sub=${s.id}`}
                    className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-500"
                  >
                    Underwrite <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* Sinbad Milestone Bar */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Compass className="h-4 w-4 text-sky-500" />
                  <span>Current Voyage Stage: <strong>{s.stage}</strong></span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STAGES.map((st) => (
                    <button
                      key={st.status}
                      onClick={() => advanceMutation.mutate({ id: s.id, ...st })}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                        s.status === st.status
                          ? "bg-sky-500/20 text-sky-400 ring-1 ring-sky-500/40"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      Set: {st.status.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
