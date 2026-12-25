"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, GitCompare } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState, GlassPanel, StatusChip } from "@/design-system/components";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function ComparisonPage() {
  const { setScenario } = useSagaStore();
  const [subId, setSubId] = useState("");

  const { data: subs } = useQuery({
    queryKey: ["cmp-subs"],
    queryFn: async () => {
      const res = await apiFetch<{ items: any[] }>("/submissions");
      if (!subId && res.items.length > 0) {
        const solaris = res.items.find((s) => s.submission_number === "SUB-2026-002");
        setSubId(solaris?.id || res.items[0].id);
      }
      return res;
    },
  });

  const { data: cmp, refetch } = useQuery({
    queryKey: ["cmp-detail", subId],
    enabled: Boolean(subId),
    queryFn: async () => {
      const res = await apiFetch<any>(`/submissions/${subId}/compare`);
      const hasConflict = res.comparisons.some((c: any) => c.comparison_status === "conflict");
      setScenario(
        hasConflict ? "WARNING" : "SUCCESS",
        "lakshmana",
        hasConflict ? "concerned" : "confident",
        hasConflict ? "Cross-document conflict detected on Twin Scrolls." : "All compared fields align."
      );
      return res;
    },
  });

  const exportJson = () => {
    if (!cmp) return;
    const blob = new Blob([JSON.stringify(cmp, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `comparison_${cmp.submission.submission_number}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Lakshmana's Twin Scroll Chamber"
      description="Side-by-side cross-document field comparison highlighting alignments, conflicts, and missing values with source evidence."
      actions={
        <div className="flex gap-2">
          <select
            aria-label="Select submission to compare"
            value={subId}
            onChange={(e) => setSubId(e.target.value)}
            className="rounded-lg border border-paleBlue/25 bg-sapphireDeep px-3 py-1.5 text-xs text-sagaWhite"
          >
            {(subs?.items || []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.submission_number} — {s.insured_name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1 rounded-lg bg-electricBlue px-3 py-1.5 text-xs font-semibold text-sagaWhite"
          >
            <GitCompare className="h-3.5 w-3.5" /> Re-Compare
          </button>
          <button
            type="button"
            onClick={exportJson}
            className="inline-flex items-center gap-1 rounded-lg border border-sagaGold/50 px-3 py-1.5 text-xs text-sagaGold"
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </button>
        </div>
      }
    >
      <GlassPanel
        title={`Cross-Document Field Matrix (${cmp?.documents?.length || 0} Documents)`}
        subtitle={cmp?.submission ? `${cmp.submission.submission_number} · ${cmp.submission.insured_name}` : ""}
      >
        {!cmp || cmp.comparisons.length === 0 ? (
          <EmptyState
            title="No Multi-Document Fields Yet"
            description="Upload at least two documents to this submission to inspect cross-document alignment."
          />
        ) : (
          <div className="space-y-3">
            {cmp.comparisons.map((row: any) => (
              <div
                key={row.field_key}
                className={`rounded-xl border p-4 ${
                  row.comparison_status === "conflict"
                    ? "border-rose-500/45 bg-rose-500/10"
                    : row.comparison_status === "partial_missing"
                    ? "border-amber-400/40 bg-amber-500/10"
                    : "border-paleBlue/20 bg-midnight/55"
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-semibold text-sagaWhite">{row.field_label}</span>
                  <StatusChip
                    label={row.comparison_status.replace("_", " ")}
                    tone={
                      row.comparison_status === "conflict"
                        ? "error"
                        : row.comparison_status === "partial_missing"
                        ? "warning"
                        : "success"
                    }
                  />
                </div>
                <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
                  {row.occurrences.map((occ: any, i: number) => (
                    <div key={i} className="rounded-lg border border-paleBlue/15 bg-sapphireDeep/75 p-2.5 text-xs">
                      <div className="font-medium text-paleBlue">{occ.document_name} (Pg {occ.source_page})</div>
                      <div className="mt-1 font-mono text-sm text-sagaGold">{occ.value}</div>
                      <div className="mt-1 truncate font-mono text-[10px] text-iceBlue/75">{occ.evidence_text}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </AppShell>
  );
}
