"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Activity, Bot, CheckCircle2, Cpu, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, KpiCard, StatusChip } from "@/design-system/components";
import { apiFetch } from "@/services/api";

export default function CommandCentrePage() {
  const { data: agentsData } = useQuery({
    queryKey: ["cmd-agents"],
    queryFn: () => apiFetch<{ agents: any[]; executions: any[] }>("/agents"),
  });
  const { data: dashData } = useQuery({
    queryKey: ["cmd-dash"],
    queryFn: () => apiFetch<any>("/analytics/dashboard"),
  });

  const k = dashData?.kpis || {};
  const agents = agentsData?.agents || [];
  const executions = agentsData?.executions || [];

  return (
    <AppShell
      title="AI Command Centre — Live Monitoring"
      description="Real-time telemetry across all 13 INSUREIQ agents, active processing, completed jobs, and Lanka exception alerts."
      actions={
        <Link href="/agents" className="btn-gold-shimmer rounded-lg px-3.5 py-1.5 text-xs">
          Open Agent Controls →
        </Link>
      }
    >
      <div className="space-y-4">
        {/* Holographic Command Centre Backdrop Strip */}
        <section className="relative overflow-hidden rounded-2xl border border-cyan-400/35">
          <img
            src="/assets/backgrounds/05_ai_command_centre.png"
            alt="INSUREIQ AI Command Centre"
            className="h-44 w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-midnight/95 via-midnight/70 to-midnight/90" />
          <div className="absolute inset-0 grid items-center gap-4 p-5 sm:grid-cols-4">
            <KpiCard label="Active Agents" value={agents.length} badge="Ready" tone="info" />
            <KpiCard label="Processed Docs" value={k.processed_documents ?? 0} badge="Verified" tone="success" />
            <KpiCard label="Agent Runs" value={executions.length} badge="Logged" tone="gold" />
            <KpiCard label="Open Exceptions" value={k.open_exceptions ?? 0} badge="Lanka" tone={k.open_exceptions > 0 ? "warning" : "success"} />
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <GlassPanel title="Agent Fleet Telemetry" subtitle="Live status & max execution depth">
            <div className="space-y-2 text-xs">
              {agents.map((ag) => (
                <div key={ag.id} className="insureiq-glass flex items-center justify-between p-3">
                  <div className="flex items-center gap-2.5">
                    <Bot className="h-4 w-4 text-cyan-300" />
                    <div>
                      <div className="font-semibold text-sagaWhite">{ag.name}</div>
                      <div className="text-[11px] text-paleBlue">
                        Guide: {ag.character_guide} · Model: {ag.model_name}
                      </div>
                    </div>
                  </div>
                  <StatusChip label={ag.status} tone="success" />
                </div>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel title="Live Execution Feed" subtitle="Audited agent runs & provider provenance">
            <div className="space-y-2 text-xs">
              {executions.length === 0 ? (
                <div className="rounded-xl border border-paleBlue/20 bg-midnight/60 p-4 text-iceBlue">
                  No agent executions recorded yet. Visit <Link href="/agents" className="text-sagaGold underline">AI Agent Command Centre</Link> to trigger an agent.
                </div>
              ) : (
                executions.slice(0, 8).map((ex) => (
                  <div key={ex.id} className="flex items-center justify-between gap-2 rounded-xl border border-paleBlue/20 bg-midnight/60 p-3">
                    <div className="flex min-w-0 items-center gap-2">
                      {ex.status === "completed" ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : ex.status === "failed" ? (
                        <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                      ) : (
                        <Activity className="h-4 w-4 shrink-0 text-cyan-300" />
                      )}
                      <div className="min-w-0">
                        <div className="truncate font-mono font-semibold text-sagaGold">{ex.agent_code}</div>
                        <div className="truncate text-[11px] text-paleBlue">
                          <Cpu className="mr-1 inline h-3 w-3" />
                          {ex.provider_used} ({ex.model_used})
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <StatusChip label={ex.status} tone={ex.status === "completed" ? "success" : "warning"} />
                      <div className="mt-1 font-mono text-[10px] text-iceBlue">{ex.duration_ms} ms</div>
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
