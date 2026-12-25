"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, StatusChip } from "@/design-system/components";
import { audioController } from "@/animations/AudioController";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function ValidationPage() {
  const { setScenario } = useSagaStore();
  const [subId, setSubId] = useState("");

  const { data: subs } = useQuery({
    queryKey: ["val-subs"],
    queryFn: async () => {
      const res = await apiFetch<{ items: any[] }>("/submissions");
      if (!subId && res.items.length > 0) setSubId(res.items[0].id);
      return res;
    },
  });

  const { data: valData, refetch } = useQuery({
    queryKey: ["val-results", subId],
    enabled: Boolean(subId),
    queryFn: () => apiFetch<{ results: any[] }>(`/submissions/${subId}/validate`),
  });

  const runValidation = async () => {
    if (!subId) return;
    setScenario("PROCESSING", "lakshmana", "focused", "Lakshmana verifying required, date, and cross-document rules...");
    const res = await apiFetch<{ results: any[] }>(`/submissions/${subId}/validate`, { method: "POST" });
    await refetch();
    const failures = res.results.filter((r) => r.status === "failed").length;
    setScenario(
      failures > 0 ? "WARNING" : "SUCCESS",
      "lakshmana",
      failures > 0 ? "concerned" : "celebrating",
      failures > 0 ? `${failures} validation rule(s) failed.` : "All validation shields verified."
    );
    audioController.playTone(failures > 0 ? "warning" : "success");
  };

  return (
    <AppShell
      title="Lakshmana's Fortress of Truth (Validation)"
      description="Deterministic format, required-field, date logic, and cross-document consistency rules."
      actions={
        <div className="flex gap-2">
          <select
            aria-label="Submission to validate"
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
            onClick={runValidation}
            className="inline-flex items-center gap-1.5 rounded-lg bg-electricBlue px-3.5 py-1.5 text-xs font-semibold text-sagaWhite"
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Execute Rules
          </button>
        </div>
      }
    >
      <GlassPanel title="Rule Execution Report">
        <div className="space-y-2.5">
          {(valData?.results || []).map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-paleBlue/20 bg-midnight/60 p-3.5 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sagaGold">{r.rule_code}</span>
                  <span className="font-semibold text-sagaWhite">{r.rule_name}</span>
                  <StatusChip label={r.severity} tone={r.severity === "critical" || r.severity === "high" ? "warning" : "info"} />
                </div>
                <p className="mt-1 text-iceBlue/85">{r.message}</p>
                {r.evidence_ref && <p className="mt-1 font-mono text-[10px] text-paleBlue/75">Evidence: {r.evidence_ref}</p>}
              </div>
              <div className="flex items-center gap-2">
                <StatusChip label={r.status} tone={r.status === "passed" ? "success" : "error"} />
                {r.document_id && (
                  <Link href={`/workspace/${r.document_id}`} className="rounded border border-paleBlue/30 px-2.5 py-1 text-[11px] text-iceBlue hover:border-sagaGold">
                    Fix in Workspace
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </GlassPanel>
    </AppShell>
  );
}
