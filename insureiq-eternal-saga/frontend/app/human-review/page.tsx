"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { UserCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState, GlassPanel, StatusChip } from "@/design-system/components";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function HumanReviewPage() {
  const { setScenario } = useSagaStore();
  const [reasons, setReasons] = useState<Record<string, string>>({});

  const { data, refetch } = useQuery({
    queryKey: ["human-reviews"],
    queryFn: () => apiFetch<{ items: any[] }>("/reviews"),
  });

  const decide = async (id: string, status: "approved" | "rejected" | "info_requested") => {
    await apiFetch(`/reviews/${id}/decide`, {
      method: "POST",
      body: JSON.stringify({ status, reason: reasons[id] || `Reviewer marked ${status}`, comments: reasons[id] || "" }),
    });
    setScenario("SUCCESS", "lakshmana", "celebrating", `Human review decision (${status}) recorded in Akashic Audit.`);
    refetch();
  };

  return (
    <AppShell
      title="Royal Court of Verification (Human Review)"
      description="Review low-confidence extractions and classifications with full source inspection and audited approval."
    >
      <GlassPanel title="Human Verification Queue">
        {(data?.items || []).length === 0 ? (
          <EmptyState title="Review Queue Clear" description="Low-confidence documents or manual escalations will appear here for human sign-off." />
        ) : (
          <div className="space-y-3">
            {data!.items.map((r) => (
              <div key={r.id} className="rounded-xl border border-paleBlue/20 bg-midnight/60 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-sagaWhite">
                    <UserCheck className="h-4 w-4 text-sagaGold" />
                    <span>{r.document_name}</span>
                  </div>
                  <StatusChip label={r.status} tone={r.status === "approved" ? "success" : r.status === "rejected" ? "error" : "review"} />
                </div>
                <p className="mt-1.5 text-iceBlue/80">{r.comments || r.decision_reason}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <input
                    value={reasons[r.id] || ""}
                    onChange={(e) => setReasons({ ...reasons, [r.id]: e.target.value })}
                    placeholder="Verification reason..."
                    className="flex-1 rounded-lg border border-paleBlue/25 bg-sapphireDeep px-3 py-1.5 text-xs text-sagaWhite"
                  />
                  <Link href={`/workspace/${r.document_id}`} className="rounded-lg border border-paleBlue/30 px-3 py-1.5 text-iceBlue">
                    Open Workspace
                  </Link>
                  <button type="button" onClick={() => decide(r.id, "approved")} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white">
                    Approve
                  </button>
                  <button type="button" onClick={() => decide(r.id, "info_requested")} className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white">
                    Request Info
                  </button>
                  <button type="button" onClick={() => decide(r.id, "rejected")} className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white">
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </AppShell>
  );
}
