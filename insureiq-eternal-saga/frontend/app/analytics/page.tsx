"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, KpiCard, StatusChip } from "@/design-system/components";
import { apiFetch, getApiBase } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function AnalyticsPage() {
  const { token } = useSagaStore();
  const { data } = useQuery({
    queryKey: ["analytics-overview"],
    queryFn: () => apiFetch<any>("/analytics/overview"),
  });

  const downloadCsv = async () => {
    const res = await fetch(`${getApiBase()}/analytics/export.csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "insureiq_analytics_export.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const k = data?.kpis || {};

  return (
    <AppShell
      title="Celestial Observatory (Analytics)"
      description="Live operational telemetry cleanly separated from versioned evaluation dataset metrics."
      actions={
        <button
          type="button"
          onClick={downloadCsv}
          className="inline-flex items-center gap-1.5 rounded-lg border border-sagaGold/60 bg-electricBlue px-3.5 py-1.5 text-xs font-semibold text-sagaWhite"
        >
          <Download className="h-3.5 w-3.5" /> Export Live CSV
        </button>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard label="Live Documents" value={k.total_documents ?? 0} badge="LIVE DB" tone="success" />
          <KpiCard label="Extracted Fields" value={k.total_extracted_fields ?? 0} badge="LIVE DB" tone="info" />
          <KpiCard label="QC Reviews Passed" value={`${k.qc_passed ?? 0}/${k.qc_reviews_total ?? 0}`} badge="LIVE DB" tone="gold" />
          <KpiCard label="Open Exceptions" value={k.open_exceptions ?? 0} badge="LIVE DB" tone={k.open_exceptions > 0 ? "warning" : "success"} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <GlassPanel title="Evaluation Dataset Benchmarks" subtitle="Explicitly labelled evaluation runs — never conflated with live production accuracy">
            <div className="space-y-2.5 text-xs">
              {(data?.evaluation_metrics || []).map((ev: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between rounded-xl border border-paleBlue/15 bg-midnight/60 p-3">
                  <div>
                    <div className="font-semibold capitalize text-sagaWhite">{ev.metric_name.replace(/_/g, " ")}</div>
                    <div className="text-[11px] text-paleBlue">
                      {ev.dataset_name} ({ev.run_version}) · n={ev.sample_size}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-sagaGold">{(ev.metric_value * 100).toFixed(1)}%</span>
                    <StatusChip label={ev.data_label.toUpperCase()} tone="info" />
                  </div>
                </div>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel title="Agent Execution Latency (Live Runs)">
            <div className="space-y-2.5 text-xs">
              {(data?.agent_performance || []).length === 0 ? (
                <p className="text-iceBlue/75">Trigger agents in the Vanara Sena Command Station to populate live latency telemetry.</p>
              ) : (
                data.agent_performance.map((ap: any) => (
                  <div key={ap.agent_code} className="flex items-center justify-between rounded-xl border border-paleBlue/15 bg-midnight/60 p-3">
                    <span className="font-mono font-semibold text-sagaWhite">{ap.agent_code}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-iceBlue">{ap.runs} run(s)</span>
                      <span className="font-mono text-sagaGold">{ap.avg_duration_ms} ms avg</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassPanel>
        </div>
      </div>
    </AppShell>
  );
}
