"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Award, CheckCircle2, Download, FileCheck, Printer } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, KpiCard, StatusChip } from "@/design-system/components";
import { audioController } from "@/animations/AudioController";
import { apiFetch, getApiBase } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function RoyalReportsPage() {
  const { token, setScenario, triggerCharacterArc } = useSagaStore();
  const [selectedSubId, setSelectedSubId] = useState("");
  const [certifiedMsg, setCertifiedMsg] = useState("");

  const { data: analytics } = useQuery({
    queryKey: ["reports-analytics"],
    queryFn: () => apiFetch<any>("/analytics/overview"),
  });

  const { data: subs } = useQuery({
    queryKey: ["reports-submissions"],
    queryFn: async () => {
      const res = await apiFetch<{ items: any[] }>("/submissions");
      if (!selectedSubId && res.items.length > 0) setSelectedSubId(res.items[0].id);
      return res;
    },
  });

  const activeSub = (subs?.items || []).find((s) => s.id === selectedSubId) || (subs?.items || [])[0];
  const k = analytics?.kpis || {};

  const downloadCsv = async () => {
    const res = await fetch(`${getApiBase()}/analytics/export.csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "insureiq_uttara_portfolio_report.csv";
    a.click();
    URL.revokeObjectURL(url);
    triggerCharacterArc({
      characterId: "bharata",
      actionLabel: "Downloaded Royal Portfolio Telemetry CSV Report",
      xpGained: 30,
    });
  };

  const downloadCertificateJson = () => {
    if (!activeSub) return;
    const cert = {
      certificate_type: "INSUREIQ Uttara Kanda Executive Submission Dossier",
      generated_at: new Date().toISOString(),
      submission_number: activeSub.submission_number,
      insured_name: activeSub.insured_name,
      line_of_business: activeSub.line_of_business,
      total_insured_value: activeSub.total_insured_value,
      completeness_score: activeSub.completeness_score,
      underwriting_decision: activeSub.underwriting_decision,
      governance_statement:
        "All extractions and citations originate from verified backend database records. Consequential underwriting authority remains strictly under authorized human sign-off.",
    };
    const blob = new Blob([JSON.stringify(cert, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeSub.submission_number}_Completion_Dossier.json`;
    a.click();
    URL.revokeObjectURL(url);
    setCertifiedMsg(`Issued Completion Dossier for ${activeSub.submission_number} — Logged to Bharata's Royal Archive.`);
    setScenario("COMPLETED", "bharata", "celebrating", `Uttara Dossier certified for ${activeSub.submission_number}.`);
    triggerCharacterArc({
      characterId: "bharata",
      actionLabel: `MISSION 07 · Return to Ayodhya Dossier Issued (${activeSub.submission_number})`,
      xpGained: 80,
      questId: "dharma_underwriting",
    });
    audioController.playTone("success");
  };

  return (
    <AppShell
      title="Return to Ayodhya — Royal Reports & Certificates"
      description="Uttara Kanda Deepavali executive reports, verified submission completion certificates, and portfolio intelligence briefs."
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-paleBlue/30 bg-sapphireDeep px-3 py-1.5 text-xs text-iceBlue hover:border-sagaGold"
          >
            <Download className="h-3.5 w-3.5" /> Export Portfolio CSV
          </button>
          <button
            type="button"
            onClick={downloadCertificateJson}
            disabled={!activeSub}
            className="btn-gold-shimmer inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs shadow disabled:opacity-50"
          >
            <Award className="h-3.5 w-3.5" /> Issue Completion Dossier
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard label="Verified Documents" value={`${k.processed_documents ?? 0}/${k.total_documents ?? 0}`} badge="UTTARA ARCHIVE" tone="success" />
          <KpiCard label="Submissions Portfolio" value={k.total_submissions ?? 0} badge="LIVE DB" tone="info" />
          <KpiCard label="Extracted Fields Audited" value={k.total_extracted_fields ?? 0} badge="TRACEABLE" tone="gold" />
          <KpiCard label="Open Exceptions" value={k.open_exceptions ?? 0} badge="RISK GATE" tone={k.open_exceptions > 0 ? "warning" : "success"} />
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <GlassPanel className="lg:col-span-5" title="Select Submission for Certification">
            <div className="space-y-2">
              {(subs?.items || []).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedSubId(s.id);
                    setCertifiedMsg("");
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left text-xs transition ${
                    activeSub?.id === s.id
                      ? "border-sagaGold bg-royalIndigo/55 text-sagaWhite"
                      : "border-paleBlue/20 bg-midnight/60 text-iceBlue hover:border-paleBlue/50"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-sagaWhite">{s.submission_number}</div>
                    <div className="truncate text-[11px] text-paleBlue">{s.insured_name}</div>
                  </div>
                  <StatusChip
                    label={s.underwriting_decision || s.status}
                    tone={s.underwriting_decision?.includes("approve") || s.underwriting_decision?.includes("bind") ? "success" : "review"}
                  />
                </button>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel
            className="lg:col-span-7"
            title="Ayodhya Deepavali Completion Certificate"
            subtitle="Live-verified portfolio & governance attestation"
            rightSlot={<FileCheck className="h-4 w-4 text-sagaGold" />}
          >
            {activeSub ? (
              <div className="space-y-4">
                <div className="relative overflow-hidden rounded-2xl border-2 border-sagaGold/55 bg-gradient-to-br from-royalIndigo/40 via-midnight/95 to-sapphireDeep/90 p-5 shadow-2xl">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sagaGold/30 pb-3">
                    <div className="flex items-center gap-2.5">
                      <img src="/assets/brand/insureiq_logo_emblem.png" alt="INSUREIQ" className="h-10 w-10 rounded-xl border border-sagaGold/60 object-cover" />
                      <div>
                        <div className="font-display text-sm font-bold tracking-wider text-sagaGold">ROYAL ATTESTATION OF INTELLIGENCE</div>
                        <div className="text-[11px] text-iceBlue/80">Uttara Kanda Governance Ledger</div>
                      </div>
                    </div>
                    <StatusChip label={activeSub.underwriting_decision || "PENDING HUMAN SIGN-OFF"} tone="gold" />
                  </div>

                  <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                    <div className="rounded-xl border border-paleBlue/20 bg-midnight/75 p-3">
                      <div className="text-[10px] uppercase text-paleBlue">Submission &amp; Insured</div>
                      <div className="mt-1 font-semibold text-sagaWhite">{activeSub.submission_number}</div>
                      <div className="text-iceBlue">{activeSub.insured_name}</div>
                    </div>
                    <div className="rounded-xl border border-paleBlue/20 bg-midnight/75 p-3">
                      <div className="text-[10px] uppercase text-paleBlue">Coverage &amp; Valuation</div>
                      <div className="mt-1 font-mono text-sm font-bold text-sagaGold">
                        ${Number(activeSub.total_insured_value || 0).toLocaleString()} TIV
                      </div>
                      <div className="text-iceBlue">{activeSub.line_of_business}</div>
                    </div>
                    <div className="rounded-xl border border-paleBlue/20 bg-midnight/75 p-3">
                      <div className="text-[10px] uppercase text-paleBlue">Completeness Gates</div>
                      <div className="mt-1 flex items-center gap-1.5 font-mono text-sm font-semibold text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" />
                        {activeSub.completeness_score ?? 0}% Verified
                      </div>
                    </div>
                    <div className="rounded-xl border border-paleBlue/20 bg-midnight/75 p-3">
                      <div className="text-[10px] uppercase text-paleBlue">Human Binding Authority</div>
                      <div className="mt-1 text-iceBlue">Enforced — AI never autonomously binds coverage</div>
                    </div>
                  </div>

                  {certifiedMsg && (
                    <div className="mt-3 rounded-xl border border-emerald-500/45 bg-emerald-500/15 p-2.5 text-xs text-emerald-200">
                      {certifiedMsg}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <Link href="/audit" className="text-cyan-300 hover:underline">
                    Inspect Corresponding Audit Ledger →
                  </Link>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-paleBlue/30 px-3 py-1.5 text-iceBlue hover:border-sagaGold"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print Certificate View
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-iceBlue">Loading verified submissions...</p>
            )}
          </GlassPanel>
        </div>
      </div>
    </AppShell>
  );
}
