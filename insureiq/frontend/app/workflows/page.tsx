"use client";

import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Clock, Save } from "lucide-react";
import { apiFetch } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";
import { ModuleHeader } from "@/components/layout/ModuleHeader";

interface WorkflowNode {
  id: string;
  label: string;
  agent: string;
  character: string;
  status: string;
}

interface WorkflowDef {
  id: string;
  name: string;
  description: string;
  status: string;
  sla_hours: number;
  nodes: WorkflowNode[];
  edges: { from: string; to: string }[];
}

export default function WorkflowsPage() {
  const qc = useQueryClient();
  const { triggerReaction } = useAppStore();
  const { data: workflows } = useQuery({
    queryKey: ["workflows"],
    queryFn: () => apiFetch<WorkflowDef[]>("/agents/workflows"),
  });

  const wf = workflows?.[0];
  const [slaHours, setSlaHours] = useState(48);
  const [nodes, setNodes] = useState<WorkflowNode[]>([]);

  useEffect(() => {
    if (wf) {
      setSlaHours(wf.sla_hours);
      setNodes(wf.nodes);
    }
  }, [wf]);

  const saveMut = useMutation({
    mutationFn: () =>
      apiFetch(`/agents/workflows/${wf?.id || "wf_commercial_core"}`, {
        method: "PUT",
        body: JSON.stringify({
          name: wf?.name || "Commercial Pipeline",
          description: wf?.description || "",
          sla_hours: slaHours,
          nodes,
          edges: wf?.edges || [],
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["workflows"] });
      triggerReaction({
        event: "workflow_integration_started",
        character: "Kevin Levin",
        franchise: "Ben 10",
        state: "success",
        message: "Kevin synchronized workflow topology and Proteus SLA clock.",
      });
    },
  });

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Workflow Designer & SLA Monitoring"
        subtitle="Kevin Levin designs pipeline nodes while Marina (Sinbad) tracks handoffs and Proteus enforces SLA targets."
        franchise="Ben 10"
        characterName="Kevin Levin"
        state="processing"
      />

      {wf && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold">{wf.name}</h2>
              <p className="text-xs text-slate-500">{wf.description}</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 font-semibold">
                <Clock className="h-4 w-4 text-sky-500" /> SLA Target (hrs):
                <input
                  type="number"
                  value={slaHours}
                  onChange={(e) => setSlaHours(Number(e.target.value))}
                  className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-white"
                />
              </label>
              <button
                onClick={() => saveMut.mutate()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-500"
              >
                <Save className="h-3.5 w-3.5" /> Save Pipeline
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {nodes.map((node, idx) => (
              <React.Fragment key={node.id}>
                <div className="w-56 rounded-2xl border border-emerald-500/30 bg-slate-950/60 p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-emerald-400">STEP {idx + 1}</span>
                    <select
                      value={node.status}
                      onChange={(e) => {
                        const next = [...nodes];
                        next[idx] = { ...node, status: e.target.value };
                        setNodes(next);
                      }}
                      className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-200"
                    >
                      <option value="completed">completed</option>
                      <option value="active">active</option>
                      <option value="pending">pending</option>
                    </select>
                  </div>
                  <div className="mt-2 font-bold text-white">{node.label}</div>
                  <div className="mt-1 text-[11px] text-slate-400">{node.agent}</div>
                  <div className="mt-2 text-[10px] font-semibold text-sky-400">
                    Character: {node.character}
                  </div>
                </div>
                {idx < nodes.length - 1 && <ArrowRight className="h-4 w-4 text-slate-500" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
