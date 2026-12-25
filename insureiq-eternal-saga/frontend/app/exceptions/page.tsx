"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState, GlassPanel, StatusChip } from "@/design-system/components";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function ExceptionsPage() {
  const { setScenario, triggerCharacterArc } = useSagaStore();
  const [resolutionText, setResolutionText] = useState<Record<string, string>>({});

  const { data, refetch } = useQuery({
    queryKey: ["exceptions"],
    queryFn: () => apiFetch<{ items: any[] }>("/exceptions"),
  });

  const act = async (id: string, action: string) => {
    await apiFetch(`/exceptions/${id}/action`, {
      method: "POST",
      body: JSON.stringify({
        action,
        comment: resolutionText[id] || undefined,
        resolution_notes: resolutionText[id] || "Resolved after discrepancy verification.",
      }),
    });
    setScenario(action === "escalate" ? "WARNING" : "SUCCESS", "jatayu", "confident", `Exception ${action} executed.`);
    triggerCharacterArc({
      characterId: "jatayu",
      actionLabel: `Lanka Exception Action Executed (${action})`,
      xpGained: 55,
      questId: "jatayu_vigil",
    });
    refetch();
  };

  return (
    <AppShell
      title="Lanka, City of Challenges (Exception Management)"
      description="Investigate high-severity discrepancies, track SLAs, escalate, resolve, and reprocess affected document stages."
    >
      <GlassPanel title="Exception Queue">
        {(data?.items || []).length === 0 ? (
          <EmptyState title="Lanka Is Calm" description="No exceptions are currently open in this workspace." />
        ) : (
          <div className="space-y-3">
            {data!.items.map((exc) => (
              <div key={exc.id} className="rounded-xl border border-paleBlue/20 bg-midnight/65 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-300" />
                    <span className="font-semibold text-sagaWhite">{exc.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusChip label={exc.severity} tone={exc.severity === "critical" || exc.severity === "high" ? "error" : "warning"} />
                    <StatusChip label={exc.status} tone={exc.status === "resolved" ? "success" : "review"} />
                  </div>
                </div>
                <p className="mt-2 text-iceBlue/85">{exc.root_cause}</p>

                {exc.status !== "resolved" && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      value={resolutionText[exc.id] || ""}
                      onChange={(e) => setResolutionText({ ...resolutionText, [exc.id]: e.target.value })}
                      placeholder="Enter investigation note or resolution rationale..."
                      className="flex-1 rounded-lg border border-paleBlue/25 bg-sapphireDeep px-3 py-1.5 text-xs text-sagaWhite"
                    />
                    {exc.document_id && (
                      <Link href={`/workspace/${exc.document_id}`} className="rounded-lg border border-paleBlue/30 px-3 py-1.5 text-iceBlue">
                        Inspect Evidence
                      </Link>
                    )}
                    <button type="button" onClick={() => act(exc.id, "resolve")} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white">
                      Resolve
                    </button>
                    <button type="button" onClick={() => act(exc.id, "retry_stage")} className="inline-flex items-center gap-1 rounded-lg bg-electricBlue px-3 py-1.5 font-semibold text-white">
                      <RotateCcw className="h-3 w-3" /> Retry Stage
                    </button>
                    <button type="button" onClick={() => act(exc.id, "escalate")} className="rounded-lg border border-rose-400/50 px-3 py-1.5 text-rose-200">
                      Escalate
                    </button>
                  </div>
                )}
                {exc.resolution_notes && (
                  <p className="mt-2 text-[11px] text-emerald-300">Resolution: {exc.resolution_notes}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </AppShell>
  );
}
