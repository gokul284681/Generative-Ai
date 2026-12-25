"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, Lock } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, StatusChip } from "@/design-system/components";
import { apiFetch } from "@/services/api";

export default function AuditTrailPage() {
  const [eventFilter, setEventFilter] = useState("");
  const { data } = useQuery({
    queryKey: ["audit-events", eventFilter],
    queryFn: () => {
      const qs = new URLSearchParams({ limit: "150" });
      if (eventFilter) qs.set("event_type", eventFilter);
      return apiFetch<{ append_only: boolean; items: any[] }>(`/audit/events?${qs.toString()}`);
    },
  });

  return (
    <AppShell
      title="Akashic Records Archive (Immutable Audit Trail)"
      description="Append-only ledger of authentication, document processing, field corrections, workflow transitions, and underwriting decisions."
      actions={
        <div className="flex items-center gap-2">
          <StatusChip label="APPEND-ONLY ENFORCED" tone="gold" />
          <input
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            placeholder="Filter event type..."
            className="rounded-lg border border-paleBlue/25 bg-sapphireDeep px-3 py-1.5 text-xs text-sagaWhite"
          />
        </div>
      }
    >
      <GlassPanel title={`Audit Events (${data?.items?.length || 0})`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-paleBlue/15 text-paleBlue">
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 pr-3">Event Type</th>
                <th className="py-2 pr-3">Actor</th>
                <th className="py-2 pr-3">Resource</th>
                <th className="py-2 pr-3">Before / After</th>
                <th className="py-2 pr-3">Correlation ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-paleBlue/10">
              {(data?.items || []).map((ev) => (
                <tr key={ev.id}>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-iceBlue/80">
                    {ev.created_at ? new Date(ev.created_at).toLocaleString() : "—"}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className="inline-flex items-center gap-1 font-mono text-sagaGold">
                      <Activity className="h-3 w-3" /> {ev.event_type}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-sagaWhite">{ev.actor_email}</td>
                  <td className="py-2.5 pr-3 text-iceBlue">
                    {ev.resource_type}: <span className="font-mono text-[11px]">{ev.resource_id.slice(0, 12)}</span>
                  </td>
                  <td className="max-w-xs truncate py-2.5 pr-3 font-mono text-[10px] text-paleBlue">
                    {ev.after ? JSON.stringify(ev.after) : ev.action}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[10px] text-iceBlue/70">
                    <Lock className="mr-1 inline h-3 w-3 text-sagaGold" />
                    {ev.correlation_id.slice(0, 12)}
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
