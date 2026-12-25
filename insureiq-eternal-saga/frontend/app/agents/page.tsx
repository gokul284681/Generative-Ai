"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bot, Play, XCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, StatusChip } from "@/design-system/components";
import { audioController } from "@/animations/AudioController";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function AgentsCommandCentrePage() {
  const { setScenario } = useSagaStore();
  const [selectedDocId, setSelectedDocId] = useState("");
  const [selectedSubId, setSelectedSubId] = useState("");
  const [runningCode, setRunningCode] = useState<string | null>(null);

  const { data: docs } = useQuery({
    queryKey: ["agent-docs"],
    queryFn: async () => {
      const res = await apiFetch<{ items: any[] }>("/documents?page_size=25");
      if (!selectedDocId && res.items.length > 0) setSelectedDocId(res.items[0].id);
      return res;
    },
  });

  const { data: subs } = useQuery({
    queryKey: ["agent-subs"],
    queryFn: async () => {
      const res = await apiFetch<{ items: any[] }>("/submissions");
      if (!selectedSubId && res.items.length > 0) setSelectedSubId(res.items[0].id);
      return res;
    },
  });

  const { data, refetch } = useQuery({
    queryKey: ["agents-list"],
    queryFn: () => apiFetch<{ agents: any[]; executions: any[] }>("/agents"),
  });

  const runAgent = async (code: string) => {
    setRunningCode(code);
    setScenario("PROCESSING", "vanara_sena", "focused", `Executing ${code} agent with bounded depth & timeout...`);
    audioController.playTone("servo");
    try {
      await apiFetch(`/agents/${code}/execute`, {
        method: "POST",
        body: JSON.stringify({ document_id: selectedDocId || null, submission_id: selectedSubId || null }),
      });
      await refetch();
      setScenario("SUCCESS", "vanara_sena", "celebrating", `Agent ${code} completed with verified evidence.`);
      audioController.playTone("success");
    } catch (err: any) {
      setScenario("FAILURE", "vanara_sena", "concerned", err?.message || "Agent execution failed.");
      audioController.playTone("error");
    } finally {
      setRunningCode(null);
    }
  };

  const cancelExec = async (execId: string) => {
    await apiFetch(`/agents/executions/${execId}/cancel`, { method: "POST" });
    refetch();
  };

  return (
    <AppShell
      title="Vanara Sena Command Station (13 AI Agents)"
      description="Orchestrate typed, evidence-grounded commercial insurance agents with bounded recursion, retries, and transparent provider reporting."
      actions={
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Target document for agent execution"
            value={selectedDocId}
            onChange={(e) => setSelectedDocId(e.target.value)}
            className="rounded-lg border border-paleBlue/25 bg-sapphireDeep px-2.5 py-1.5 text-xs text-sagaWhite"
          >
            {(docs?.items || []).map((d) => (
              <option key={d.id} value={d.id}>
                Doc: {d.original_filename}
              </option>
            ))}
          </select>
          <select
            aria-label="Target submission for agent execution"
            value={selectedSubId}
            onChange={(e) => setSelectedSubId(e.target.value)}
            className="rounded-lg border border-paleBlue/25 bg-sapphireDeep px-2.5 py-1.5 text-xs text-sagaWhite"
          >
            {(subs?.items || []).map((s) => (
              <option key={s.id} value={s.id}>
                Sub: {s.submission_number}
              </option>
            ))}
          </select>
        </div>
      }
    >
      <div className="space-y-4">
        <GlassPanel title={`Specialized Agent Workforce (${data?.agents?.length || 0})`}>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {(data?.agents || []).map((ag) => (
              <div key={ag.id} className="flex flex-col justify-between rounded-xl border border-paleBlue/20 bg-midnight/60 p-4 text-xs">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-sagaWhite">
                      <Bot className="h-4 w-4 text-sagaGold" />
                      {ag.name}
                    </span>
                    <StatusChip label={ag.character_guide} tone="gold" />
                  </div>
                  <p className="mt-1.5 text-iceBlue/80">{ag.purpose}</p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-paleBlue/15 pt-2.5 text-[11px] text-paleBlue">
                  <span>Model: {ag.model_name} · MaxDepth {ag.max_depth}</span>
                  <button
                    type="button"
                    disabled={runningCode === ag.code}
                    onClick={() => runAgent(ag.code)}
                    className="inline-flex items-center gap-1 rounded-lg bg-electricBlue px-2.5 py-1 font-semibold text-sagaWhite hover:bg-sapphire disabled:opacity-50"
                  >
                    <Play className="h-3 w-3" /> {runningCode === ag.code ? "Running" : "Execute"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </GlassPanel>

        <GlassPanel title="Recent Agent Executions & Traceability">
          <div className="space-y-2.5">
            {(data?.executions || []).map((ex) => (
              <div key={ex.id} className="rounded-xl border border-paleBlue/20 bg-midnight/65 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-sagaGold">{ex.agent_code}</span>
                    <span className="text-paleBlue">Provider: {ex.provider_used} ({ex.model_used})</span>
                    <span className="tabular-nums text-iceBlue">{ex.duration_ms}ms</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusChip label={ex.status} tone={ex.status === "completed" ? "success" : ex.status === "failed" ? "error" : "info"} />
                    {ex.status === "running" && (
                      <button type="button" onClick={() => cancelExec(ex.id)} className="inline-flex items-center gap-1 text-rose-300">
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
                <pre className="mt-2 max-h-28 overflow-auto rounded bg-sapphireDeep/75 p-2 font-mono text-[10px] text-iceBlue">
                  {JSON.stringify(ex.output, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        </GlassPanel>
      </div>
    </AppShell>
  );
}
