"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Layers, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ConfidenceBar, GlassPanel, StatusChip } from "@/design-system/components";
import { audioController } from "@/animations/AudioController";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

const TAXONOMY_OPTIONS = [
  "applications",
  "submissions",
  "policies",
  "endorsements",
  "certificates",
  "schedules",
  "loss_runs",
  "inspection_reports",
  "financial_statements",
  "correspondence",
  "supporting_documents",
  "unknown",
];

export default function ClassificationPage() {
  const { setScenario } = useSagaStore();
  const [overrideTarget, setOverrideTarget] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, refetch } = useQuery({
    queryKey: ["cls-docs"],
    queryFn: () => apiFetch<{ items: any[] }>("/documents?page_size=50"),
  });

  const runClassify = async (docId: string, categoryCode?: string) => {
    setBusyId(docId);
    setScenario("PROCESSING", "hanuman", "focused", "Hanuman analyzing taxonomy markers in Dandakaranya...");
    try {
      await apiFetch(`/documents/${docId}/classify`, {
        method: "POST",
        body: categoryCode ? JSON.stringify({ category_code: categoryCode, reason: "Analyst override in Dandakaranya" }) : undefined,
      });
      await refetch();
      setScenario("SUCCESS", "hanuman", "celebrating", "Classification recorded and audited.");
      audioController.playTone("success");
    } catch {
      setScenario("FAILURE", "hanuman", "concerned", "Classification request failed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppShell
      title="Dandakaranya Classification Forest"
      description="12-category commercial insurance classification with rationale evidence, low-confidence routing, and audited overrides."
    >
      <GlassPanel title="Classified Documents & Confidence Telemetry">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-paleBlue/15 text-paleBlue">
                <th className="py-2 pr-3">Document</th>
                <th className="py-2 pr-3">Predicted Category</th>
                <th className="py-2 pr-3">Confidence</th>
                <th className="py-2 pr-3">Evidence Rationale</th>
                <th className="py-2 pr-3">Actions / Audited Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-paleBlue/10">
              {(data?.items || []).map((doc) => (
                <tr key={doc.id}>
                  <td className="py-3 pr-3 font-medium text-sagaWhite">{doc.original_filename}</td>
                  <td className="py-3 pr-3">
                    <StatusChip
                      label={doc.category_code.replace("_", " ")}
                      tone={(doc.classification_confidence || 0) < 0.72 ? "review" : "info"}
                    />
                  </td>
                  <td className="py-3 pr-3">
                    <ConfidenceBar value={doc.classification_confidence} />
                  </td>
                  <td className="max-w-xs py-3 pr-3 text-iceBlue/80">{doc.classification_rationale}</td>
                  <td className="py-3 pr-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === doc.id}
                        onClick={() => runClassify(doc.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-paleBlue/30 bg-royalIndigo/60 px-2.5 py-1 text-[11px] text-sagaWhite"
                      >
                        <Sparkles className="h-3 w-3 text-sagaGold" /> Re-Classify
                      </button>
                      <select
                        aria-label={`Override category for ${doc.original_filename}`}
                        value={overrideTarget[doc.id] || doc.category_code}
                        onChange={(e) => setOverrideTarget({ ...overrideTarget, [doc.id]: e.target.value })}
                        className="rounded-lg border border-paleBlue/25 bg-midnight px-2 py-1 text-[11px] text-iceBlue"
                      >
                        {TAXONOMY_OPTIONS.map((c) => (
                          <option key={c} value={c}>
                            {c.replace("_", " ")}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={busyId === doc.id}
                        onClick={() => runClassify(doc.id, overrideTarget[doc.id] || doc.category_code)}
                        className="inline-flex items-center gap-1 rounded-lg bg-electricBlue px-2.5 py-1 text-[11px] font-semibold text-sagaWhite"
                      >
                        <Layers className="h-3 w-3" /> Override
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>
    </AppShell>
  );
}
