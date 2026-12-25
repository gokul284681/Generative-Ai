"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Play, RotateCcw, Save, Workflow as WorkflowIcon } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, StatusChip } from "@/design-system/components";
import { audioController } from "@/animations/AudioController";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function WorkflowsPage() {
  const { setScenario, triggerCharacterArc } = useSagaStore();
  const [selectedDocId, setSelectedDocId] = useState("");
  const [selectedNodeIdx, setSelectedNodeIdx] = useState<number>(0);
  const [changeNote, setChangeNote] = useState("Adjusted retry & timeout thresholds");

  const { data: docs } = useQuery({
    queryKey: ["wf-docs"],
    queryFn: async () => {
      const res = await apiFetch<{ items: any[] }>("/documents?page_size=25");
      if (!selectedDocId && res.items.length > 0) setSelectedDocId(res.items[0].id);
      return res;
    },
  });

  const { data: wfData, refetch } = useQuery({
    queryKey: ["workflows"],
    queryFn: () => apiFetch<{ items: any[] }>("/workflows"),
  });

  const wf = wfData?.items?.[0];
  const activeVersion = wf?.versions?.find((v: any) => v.id === wf.active_version_id) || wf?.versions?.[0];
  const [editableNodes, setEditableNodes] = useState<any[] | null>(null);
  const nodes = editableNodes || activeVersion?.nodes || [];
  const latestExec = wf?.executions?.[0];

  const runBridge = async () => {
    if (!wf || !selectedDocId) return;
    setScenario("PROCESSING", "rama", "focused", "Executing Ram Setu 13-stage bridge...");
    audioController.playTone("servo");
    const res = await apiFetch<any>(`/workflows/${wf.id}/execute`, {
      method: "POST",
      body: JSON.stringify({ document_id: selectedDocId }),
    });
    await refetch();
    setScenario(
      res.execution.status === "completed" ? "COMPLETED" : "WARNING",
      "vanara_sena",
      res.execution.status === "completed" ? "celebrating" : "explaining",
      `Ram Setu execution ${res.execution.status} at stage ${res.execution.current_stage}.`
    );
    triggerCharacterArc({
      characterId: "vanara_sena",
      actionLabel: `Traversed 13-Stage Ram Setu Bridge (${res.execution.status})`,
      xpGained: 65,
      questId: "vanara_bridge",
    });
    audioController.playTone(res.execution.status === "completed" ? "success" : "bell");
  };

  const publishVersion = async () => {
    if (!wf || !activeVersion) return;
    await apiFetch(`/workflows/${wf.id}/versions`, {
      method: "POST",
      body: JSON.stringify({
        nodes,
        edges: activeVersion.edges,
        change_note: changeNote,
      }),
    });
    setEditableNodes(null);
    await refetch();
    setScenario("SUCCESS", "rama", "confident", "New Ram Setu workflow version published.");
  };

  const rollbackVersion = async (verId: string) => {
    if (!wf) return;
    await apiFetch(`/workflows/${wf.id}/rollback/${verId}`, { method: "POST" });
    setEditableNodes(null);
    await refetch();
  };

  return (
    <AppShell
      title="Ram Setu Bridge (Workflow Orchestration)"
      description="13-stage commercial document workflow builder with versioning, rollback, and backend-verified stage illumination."
      actions={
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Select document to execute workflow"
            value={selectedDocId}
            onChange={(e) => setSelectedDocId(e.target.value)}
            className="rounded-lg border border-paleBlue/25 bg-sapphireDeep px-2.5 py-1.5 text-xs text-sagaWhite"
          >
            {(docs?.items || []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.original_filename}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={runBridge}
            className="inline-flex items-center gap-1.5 rounded-lg bg-electricBlue px-3.5 py-1.5 text-xs font-semibold text-sagaWhite"
          >
            <Play className="h-3.5 w-3.5" /> Traverse Ram Setu
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Visual 13-Stage Bridge */}
        <GlassPanel
          title={wf?.name || "Ram Setu Bridge"}
          subtitle={latestExec ? `Latest Execution Status: ${latestExec.status} (Stage: ${latestExec.current_stage})` : ""}
        >
          <div className="flex gap-2 overflow-x-auto pb-3">
            {nodes.map((n: any, idx: number) => {
              const st = latestExec?.stage_states?.[n.id];
              const isDone = st?.status === "completed";
              const isWarn = st?.status === "warning" || st?.status === "waiting_human" || st?.status === "waiting_gate";
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedNodeIdx(idx)}
                  className={`min-w-[140px] shrink-0 rounded-xl border p-3 text-left text-xs transition ${
                    selectedNodeIdx === idx
                      ? "ring-2 ring-sagaGold"
                      : ""
                  } ${
                    isDone
                      ? "border-sagaGold/70 bg-gradient-to-b from-royalIndigo to-emerald-950/50"
                      : isWarn
                      ? "border-amber-400/60 bg-amber-950/30"
                      : "border-paleBlue/25 bg-midnight/70"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] text-paleBlue">
                    <span>Stage {idx + 1}</span>
                    <span>{n.character}</span>
                  </div>
                  <div className="mt-1 font-semibold text-sagaWhite">{n.label}</div>
                  <div className="mt-2">
                    <StatusChip
                      label={st?.status || "ready"}
                      tone={isDone ? "success" : isWarn ? "warning" : "pending"}
                    />
                  </div>
                  {st?.note && <p className="mt-1.5 line-clamp-2 text-[10px] text-iceBlue/75">{st.note}</p>}
                </button>
              );
            })}
          </div>
        </GlassPanel>

        <div className="grid gap-4 lg:grid-cols-12">
          {/* Selected Stage Config */}
          <GlassPanel className="lg:col-span-6" title="Stage Node Configuration">
            {nodes[selectedNodeIdx] && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-2 font-semibold text-sagaWhite">
                  <WorkflowIcon className="h-4 w-4 text-sagaGold" />
                  <span>{nodes[selectedNodeIdx].label}</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-paleBlue">Max Retries</label>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={nodes[selectedNodeIdx].retry_max}
                      onChange={(e) => {
                        const copy = nodes.map((item: any, idx: number) =>
                          idx === selectedNodeIdx ? { ...item, retry_max: Number(e.target.value) } : item
                        );
                        setEditableNodes(copy);
                      }}
                      className="w-full rounded-lg border border-paleBlue/25 bg-midnight px-3 py-1.5 text-sagaWhite"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-paleBlue">Timeout (Seconds)</label>
                    <input
                      type="number"
                      min={5}
                      value={nodes[selectedNodeIdx].timeout_sec}
                      onChange={(e) => {
                        const copy = nodes.map((item: any, idx: number) =>
                          idx === selectedNodeIdx ? { ...item, timeout_sec: Number(e.target.value) } : item
                        );
                        setEditableNodes(copy);
                      }}
                      className="w-full rounded-lg border border-paleBlue/25 bg-midnight px-3 py-1.5 text-sagaWhite"
                    />
                  </div>
                </div>
                <input
                  value={changeNote}
                  onChange={(e) => setChangeNote(e.target.value)}
                  placeholder="Version change note..."
                  className="w-full rounded-lg border border-paleBlue/25 bg-midnight px-3 py-1.5 text-sagaWhite"
                />
                <button
                  type="button"
                  onClick={publishVersion}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-electricBlue px-4 py-2 font-semibold text-sagaWhite"
                >
                  <Save className="h-3.5 w-3.5" /> Save &amp; Publish New Version
                </button>
              </div>
            )}
          </GlassPanel>

          {/* Version History & Safe Rollback */}
          <GlassPanel className="lg:col-span-6" title="Workflow Versions & Safe Rollback">
            <div className="space-y-2">
              {(wf?.versions || []).map((v: any) => (
                <div key={v.id} className="flex items-center justify-between rounded-xl border border-paleBlue/20 bg-midnight/55 p-3 text-xs">
                  <div>
                    <div className="font-semibold text-sagaWhite">
                      Version v{v.version_number}
                      {v.id === wf.active_version_id && (
                        <span className="ml-2 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-iceBlue/75">{v.change_note}</p>
                  </div>
                  {v.id !== wf.active_version_id && (
                    <button
                      type="button"
                      onClick={() => rollbackVersion(v.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-sagaGold/50 px-2.5 py-1 text-[11px] text-sagaGold"
                    >
                      <RotateCcw className="h-3 w-3" /> Rollback
                    </button>
                  )}
                </div>
              ))}
            </div>
          </GlassPanel>
        </div>
      </div>
    </AppShell>
  );
}
