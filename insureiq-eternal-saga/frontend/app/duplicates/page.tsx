"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { CopyCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState, GlassPanel, StatusChip } from "@/design-system/components";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function DuplicatesPage() {
  const { setScenario } = useSagaStore();
  const { data, refetch } = useQuery({
    queryKey: ["duplicates"],
    queryFn: () => apiFetch<{ items: any[] }>("/duplicates"),
  });

  const resolve = async (id: string, resolution_status: "confirmed_duplicate" | "false_positive") => {
    await apiFetch(`/duplicates/${id}/resolve`, {
      method: "POST",
      body: JSON.stringify({ resolution_status }),
    });
    setScenario("SUCCESS", "jatayu", "confident", `Duplicate candidate marked ${resolution_status}.`);
    refetch();
  };

  return (
    <AppShell
      title="Jatayu's Mirror Watchtower (Duplicate Detection)"
      description="Exact SHA-256 hash and metadata duplicate detection. Documents are never automatically deleted."
    >
      <GlassPanel title="Duplicate Candidates">
        {(data?.items || []).length === 0 ? (
          <EmptyState
            title="No Duplicate Candidates Detected"
            description="Uploading a duplicate PDF or identical file hash will trigger Jatayu's Watchtower alert here."
          />
        ) : (
          <div className="space-y-3">
            {data!.items.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-paleBlue/20 bg-midnight/60 p-4 text-xs">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-sagaWhite">
                    <CopyCheck className="h-4 w-4 text-sagaGold" />
                    <span>{d.source_filename}</span>
                    <span className="text-paleBlue">↔</span>
                    <span>{d.target_filename}</span>
                  </div>
                  <p className="mt-1 text-iceBlue/80">{d.explanation}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusChip
                    label={d.resolution_status}
                    tone={d.resolution_status === "pending_review" ? "warning" : "success"}
                  />
                  {d.resolution_status === "pending_review" && (
                    <>
                      <button
                        type="button"
                        onClick={() => resolve(d.id, "confirmed_duplicate")}
                        className="rounded-lg bg-electricBlue px-3 py-1.5 text-xs font-semibold text-sagaWhite"
                      >
                        Confirm Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => resolve(d.id, "false_positive")}
                        className="rounded-lg border border-paleBlue/30 px-3 py-1.5 text-xs text-iceBlue"
                      >
                        False Positive
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </AppShell>
  );
}
