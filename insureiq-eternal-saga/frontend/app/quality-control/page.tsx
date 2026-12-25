"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Award } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, StatusChip } from "@/design-system/components";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function QualityControlPage() {
  const { setScenario } = useSagaStore();
  const [notes, setNotes] = useState<Record<string, string>>({});

  const { data, refetch } = useQuery({
    queryKey: ["qc-reviews"],
    queryFn: () => apiFetch<{ items: any[] }>("/qc/reviews"),
  });

  const submitQc = async (id: string, outcome: "passed" | "failed" | "remediated") => {
    await apiFetch(`/qc/reviews/${id}/complete`, {
      method: "POST",
      body: JSON.stringify({ outcome, notes: notes[id] || `QC marked ${outcome}`, discrepancy_count: outcome === "failed" ? 1 : 0 }),
    });
    setScenario(outcome === "failed" ? "WARNING" : "SUCCESS", "jatayu", "confident", `QC review recorded as ${outcome}.`);
    refetch();
  };

  return (
    <AppShell
      title="Jatayu's Quality Observatory"
      description="Sampled quality control inspections, field discrepancy verification, and analyst outcomes."
    >
      <GlassPanel title="Quality Control Queue">
        <div className="space-y-3">
          {(data?.items || []).map((qc) => (
            <div key={qc.id} className="rounded-xl border border-paleBlue/20 bg-midnight/60 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-sagaGold" />
                  <span className="font-semibold text-sagaWhite">{qc.document_name}</span>
                  <span className="text-paleBlue">Sampling: {qc.sampling_reason}</span>
                </div>
                <StatusChip label={qc.outcome} tone={qc.outcome === "passed" || qc.outcome === "remediated" ? "success" : qc.outcome === "failed" ? "error" : "review"} />
              </div>

              <p className="mt-2 text-iceBlue/85">{qc.notes}</p>
              {qc.checklist?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {qc.checklist.map((c: any, idx: number) => (
                    <StatusChip key={idx} label={`${c.item}: ${c.status}`} tone={c.status === "passed" ? "success" : "error"} />
                  ))}
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  value={notes[qc.id] || ""}
                  onChange={(e) => setNotes({ ...notes, [qc.id]: e.target.value })}
                  placeholder="QC verification notes..."
                  className="flex-1 rounded-lg border border-paleBlue/25 bg-sapphireDeep px-3 py-1.5 text-xs text-sagaWhite"
                />
                <Link href={`/workspace/${qc.document_id}`} className="rounded-lg border border-paleBlue/30 px-3 py-1.5 text-xs text-iceBlue">
                  Inspect Document
                </Link>
                <button type="button" onClick={() => submitQc(qc.id, "passed")} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white">
                  Pass QC
                </button>
                <button type="button" onClick={() => submitQc(qc.id, "remediated")} className="rounded-lg bg-electricBlue px-3 py-1.5 font-semibold text-white">
                  Remediate
                </button>
                <button type="button" onClick={() => submitQc(qc.id, "failed")} className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white">
                  Fail QC
                </button>
              </div>
            </div>
          ))}
        </div>
      </GlassPanel>
    </AppShell>
  );
}
