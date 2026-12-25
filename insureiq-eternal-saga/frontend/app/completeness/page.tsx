"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Lock } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, StatusChip } from "@/design-system/components";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function CompletenessPage() {
  const { setScenario } = useSagaStore();
  const [subId, setSubId] = useState("");

  const { data: subs } = useQuery({
    queryKey: ["comp-subs"],
    queryFn: async () => {
      const res = await apiFetch<{ items: any[] }>("/submissions");
      if (!subId && res.items.length > 0) setSubId(res.items[0].id);
      return res;
    },
  });

  const { data, refetch } = useQuery({
    queryKey: ["comp-gates", subId],
    enabled: Boolean(subId),
    queryFn: async () => {
      const res = await apiFetch<any>(`/submissions/${subId}/completeness`);
      const allOk = res.gates.every((g: any) => g.is_satisfied);
      setScenario(
        allOk ? "COMPLETED" : "WARNING",
        "lakshmana",
        allOk ? "celebrating" : "explaining",
        `Completeness Score: ${res.completeness_score ?? 0}%`
      );
      return res;
    },
  });

  return (
    <AppShell
      title="Seven Gates of Completeness"
      description="Each gate illuminates solely upon backend verification of required documents, fields, signatures, schedules, and reviews."
      actions={
        <div className="flex gap-2">
          <select
            aria-label="Select submission for completeness check"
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
            className="rounded-lg bg-electricBlue px-3.5 py-1.5 text-xs font-semibold text-sagaWhite"
          >
            Verify Gates
          </button>
        </div>
      }
    >
      <GlassPanel
        title={`Submission Completeness: ${data?.completeness_score ?? 0}%`}
        subtitle="Gates stay sealed until real database requirements are satisfied."
      >
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {(data?.gates || []).map((g: any) => (
            <div
              key={g.id}
              className={`rounded-2xl border p-4 transition ${
                g.is_satisfied
                  ? "border-sagaGold/65 bg-gradient-to-br from-royalIndigo/55 to-emerald-950/35"
                  : "border-paleBlue/20 bg-midnight/70"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-sagaGold">GATE {g.gate_number}/7</span>
                {g.is_satisfied ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                ) : (
                  <Lock className="h-5 w-5 text-amber-300" />
                )}
              </div>
              <h3 className="mt-2 font-display text-sm font-semibold text-sagaWhite">{g.gate_name}</h3>
              <p className="mt-1 text-xs text-iceBlue/80">{g.details}</p>
              <div className="mt-3">
                <StatusChip label={g.is_satisfied ? "ILLUMINATED" : "INCOMPLETE"} tone={g.is_satisfied ? "success" : "warning"} />
              </div>
            </div>
          ))}
        </div>
      </GlassPanel>
    </AppShell>
  );
}
