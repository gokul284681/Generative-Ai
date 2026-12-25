"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Play, Settings2 } from "lucide-react";
import { apiFetch } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { CharacterAvatarRenderer } from "@/character-engine/CharacterAvatarRenderer";
import { ThreeCharacterOrb } from "@/character-engine/ThreeCharacterOrb";

interface AgentRecord {
  id: string;
  name: string;
  role_type: string;
  assigned_alien: string;
  alien_id: string;
  supervisor_character: string;
  model_provider: string;
  model_name: string;
  status: string;
  description: string;
  confidence_threshold: number;
  human_approval_required: boolean;
  total_runs: number;
  avg_latency_ms: number;
}

interface AgentRun {
  id: string;
  agent_id: string;
  submission_id: string | null;
  triggered_by: string;
  status: string;
  output_summary: string;
  steps: { node: string; status: string; detail: string }[];
  latency_ms: number;
  created_at: string;
}

export default function AIAgentsPage() {
  const qc = useQueryClient();
  const { reducedMotion, triggerReaction } = useAppStore();
  const [selectedSub, setSelectedSub] = useState("sub_001");
  const [activeRun, setActiveRun] = useState<AgentRun | null>(null);

  const { data: agents } = useQuery({
    queryKey: ["ai-agents"],
    queryFn: () => apiFetch<AgentRecord[]>("/agents"),
  });

  const { data: runs } = useQuery({
    queryKey: ["agent-runs"],
    queryFn: () => apiFetch<AgentRun[]>("/agents/runs/history"),
  });

  const runMut = useMutation({
    mutationFn: (agentId: string) =>
      apiFetch<AgentRun>(`/agents/${agentId}/run`, {
        method: "POST",
        body: JSON.stringify({ submission_id: selectedSub }),
      }),
    onSuccess: (run, agentId) => {
      const ag = (agents || []).find((a) => a.id === agentId);
      setActiveRun(run);
      qc.invalidateQueries({ queryKey: ["ai-agents"] });
      qc.invalidateQueries({ queryKey: ["agent-runs"] });
      triggerReaction({
        event: "agent_activated",
        character: ag?.assigned_alien || "Ben Tennyson",
        franchise: "Ben 10",
        state: "celebration",
        message: `${ag?.assigned_alien} executed ${ag?.name} in ${run.latency_ms}ms.`,
      });
    },
  });

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Ben 10 AI Agent Command Centre"
        subtitle="Ben Tennyson orchestrates, Gwen configures intelligence, Kevin wires integrations, Rook monitors execution, and Grandpa Max oversees telemetry."
        franchise="Ben 10"
        characterName="Ben Tennyson"
        state={runMut.isPending ? "processing" : "idle"}
        rightSlot={
          <select
            value={selectedSub}
            onChange={(e) => setSelectedSub(e.target.value)}
            className="rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="sub_001">SUB-2026-1042 (Apex Cold-Chain)</option>
            <option value="sub_002">SUB-2026-1048 (Pacific Robotics)</option>
            <option value="sub_003">SUB-2026-1051 (Beacon BioPharma)</option>
            <option value="sub_004">SUB-2026-1055 (Summit Ridge Timber)</option>
          </select>
        }
      />

      {/* Command Leadership + 3D Omnitrix Core */}
      <div className="grid gap-4 lg:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 lg:col-span-2">
          <ThreeCharacterOrb
            accentHex="#10b981"
            state={runMut.isPending ? "processing" : "idle"}
            reducedMotion={reducedMotion}
            label="Omnitrix Agent Core"
          />
          <div className="text-xs">
            <div className="font-bold text-emerald-400">Omnitrix Multi-Agent Core (Local-First Ollama)</div>
            <p className="mt-1 text-slate-400">
              All 8 required InsureIQ AI agents are paired with distinct Omnitrix transformations
              and guarded by mandatory human-approval gates.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-white p-4 dark:bg-slate-900/70">
          <CharacterAvatarRenderer characterName="Gwen Tennyson" franchise="Ben 10" state="assistance" size="sm" />
          <div className="text-xs">
            <div className="font-bold">Gwen Tennyson</div>
            <div className="text-slate-400">AI Intelligence & Threshold Governance</div>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-white p-4 dark:bg-slate-900/70">
          <CharacterAvatarRenderer characterName="Grandpa Max (Max Tennyson)" franchise="Ben 10" state="idle" size="sm" />
          <div className="text-xs">
            <div className="font-bold">Grandpa Max & Rook</div>
            <div className="text-slate-400">Telemetry & Operational Oversight</div>
          </div>
        </div>
      </div>

      {/* 8 Omnitrix Agent Cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {(agents || []).map((ag) => (
          <div
            key={ag.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <CharacterAvatarRenderer
                  characterName={ag.assigned_alien}
                  franchise="Ben 10"
                  state={runMut.isPending && runMut.variables === ag.id ? "processing" : "idle"}
                  size="sm"
                />
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                  {ag.assigned_alien}
                </span>
              </div>
              <h3 className="mt-3 text-sm font-bold">{ag.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {ag.description}
              </p>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-200/70 pt-3 text-[11px] dark:border-slate-800">
              <div className="flex justify-between text-slate-400">
                <span><Settings2 className="mr-1 inline h-3 w-3" />{ag.model_provider}/{ag.model_name}</span>
                <span>{ag.total_runs} runs</span>
              </div>
              <button
                onClick={() => runMut.mutate(ag.id)}
                disabled={runMut.isPending}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" /> Execute {ag.assigned_alien}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Latest Run Trace + Execution History */}
      {activeRun && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-5 text-xs">
          <div className="font-bold text-emerald-400">
            Latest Execution Trace ({activeRun.id}) • {activeRun.latency_ms}ms
          </div>
          <p className="mt-1 text-slate-200">{activeRun.output_summary}</p>
          <div className="mt-3 grid gap-2 md:grid-cols-3">
            {activeRun.steps.map((st, idx) => (
              <div key={idx} className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="font-mono font-bold text-emerald-400">{st.node}</div>
                <div className="mt-1 text-slate-300">{st.detail}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold">
          <Activity className="h-4 w-4 text-emerald-500" /> Recent Agent Orchestration Runs
        </div>
        <div className="space-y-2 text-xs">
          {(runs || []).slice(0, 8).map((r) => (
            <div key={r.id} className="flex flex-wrap justify-between gap-2 rounded-xl border border-slate-800 p-3">
              <div>
                <span className="font-mono font-bold text-emerald-400">{r.agent_id}</span>
                <span className="ml-2 text-slate-300">{r.output_summary}</span>
              </div>
              <span className="font-mono text-slate-400">{r.latency_ms}ms</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
