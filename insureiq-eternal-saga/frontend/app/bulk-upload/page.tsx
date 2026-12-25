"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Files, RotateCcw, XCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlassPanel, StatusChip } from "@/design-system/components";
import { audioController } from "@/animations/AudioController";
import { apiFetch, getApiBase } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function BulkUploadPage() {
  const { token, activeWorkspaceId, setScenario } = useSagaStore();
  const [files, setFiles] = useState<File[]>([]);
  const [submissionId, setSubmissionId] = useState("");
  const [running, setRunning] = useState(false);
  const [batchReport, setBatchReport] = useState<any>(null);
  const [error, setError] = useState("");

  const { data: subs } = useQuery({
    queryKey: ["bulk-subs"],
    queryFn: () => apiFetch<{ items: any[] }>("/submissions"),
  });

  const { data: tasks, refetch: refetchTasks } = useQuery({
    queryKey: ["bulk-tasks"],
    queryFn: () => apiFetch<{ items: any[] }>("/documents/tasks"),
  });

  const runBulkUpload = async () => {
    if (files.length === 0) return;
    setRunning(true);
    setError("");
    setScenario("PROCESSING", "vanara_sena", "focused", `Vanara Sena processing ${files.length} files in parallel...`);
    audioController.playTone("servo");

    try {
      const form = new FormData();
      files.forEach((f) => form.append("files", f));
      if (submissionId) form.append("submission_id", submissionId);
      if (activeWorkspaceId) form.append("workspace_id", activeWorkspaceId);

      const resp = await fetch(`${getApiBase()}/documents/bulk-upload`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.detail || "Bulk upload failed");

      setBatchReport(data);
      if (data.status === "partial_success") {
        setScenario("PARTIAL_SUCCESS", "vanara_sena", "concerned", `${data.succeeded} succeeded, ${data.failed} failed.`);
        audioController.playTone("warning");
      } else if (data.status === "completed") {
        setScenario("SUCCESS", "vanara_sena", "celebrating", `All ${data.succeeded} batch documents verified.`);
        audioController.playTone("success");
      } else {
        setScenario("FAILURE", "vanara_sena", "frustrated", "All batch items failed validation.");
        audioController.playTone("error");
      }
      refetchTasks();
    } catch (err: any) {
      setError(err?.message || "Batch upload failed");
      setScenario("FAILURE", "vanara_sena", "concerned", err?.message || "Batch error");
    } finally {
      setRunning(false);
    }
  };

  const handleTaskAction = async (taskId: string, action: "retry" | "cancel") => {
    try {
      await apiFetch(`/documents/tasks/${taskId}/${action}`, { method: "POST" });
      refetchTasks();
    } catch (err: any) {
      setError(err?.message || `Failed to ${action} task`);
    }
  };

  return (
    <AppShell
      title="Vanara Sena Processing Grounds"
      description="Multi-document batch ingestion with real per-file job stations, partial-success accounting, retry, and cancellation."
    >
      <div className="space-y-4">
        <GlassPanel title="Batch Ingestion Launcher">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs text-iceBlue">Select Multiple Documents</label>
              <input
                type="file"
                multiple
                aria-label="Choose multiple files for bulk upload"
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
                className="w-full rounded-xl border border-paleBlue/30 bg-midnight/65 p-3 text-xs text-iceBlue file:mr-3 file:rounded-lg file:border-0 file:bg-electricBlue file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sagaWhite"
              />
              {files.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {files.map((f, i) => (
                    <span key={i} className="rounded-lg border border-paleBlue/25 bg-sapphireDeep px-2 py-1 text-[11px] text-iceBlue">
                      {f.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-iceBlue">Target Submission</label>
                <select
                  value={submissionId}
                  onChange={(e) => setSubmissionId(e.target.value)}
                  className="w-full rounded-xl border border-paleBlue/25 bg-midnight/75 px-3 py-2 text-xs text-sagaWhite"
                >
                  <option value="">Standalone Batch</option>
                  {(subs?.items || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.submission_number} — {s.insured_name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                disabled={running || files.length === 0}
                onClick={runBulkUpload}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-sagaGold/60 bg-electricBlue py-2.5 text-xs font-semibold text-sagaWhite hover:bg-sapphire disabled:opacity-50"
              >
                <Files className="h-4 w-4" />
                <span>{running ? "Vanara Sena Ingesting..." : `Launch Batch (${files.length} files)`}</span>
              </button>
            </div>
          </div>

          {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}

          {batchReport && (
            <div className="mt-4 rounded-xl border border-paleBlue/25 bg-midnight/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-sagaWhite">
                  Batch {batchReport.batch_id}: {batchReport.succeeded} Succeeded · {batchReport.failed} Failed
                </div>
                <StatusChip
                  label={batchReport.status}
                  tone={
                    batchReport.status === "completed"
                      ? "success"
                      : batchReport.status === "partial_success"
                      ? "warning"
                      : "error"
                  }
                />
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {batchReport.items.map((item: any) => (
                  <div key={item.task_id} className="rounded-lg border border-paleBlue/20 bg-sapphireDeep/70 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sagaGold">Station #{item.station}</span>
                      <StatusChip label={item.status} tone={item.status === "completed" ? "success" : "error"} />
                    </div>
                    <div className="mt-1 truncate font-medium text-sagaWhite">{item.filename}</div>
                    {item.error ? (
                      <p className="mt-1 text-[11px] text-rose-300">{item.error}</p>
                    ) : (
                      <Link href={`/workspace/${item.document.id}`} className="mt-1 inline-block text-[11px] text-paleBlue hover:text-sagaGold">
                        Open Workspace →
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </GlassPanel>

        <GlassPanel title="Vanara Job Stations (Persisted Backend Tasks)">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-paleBlue/15 text-paleBlue">
                  <th className="py-2 pr-3">Batch</th>
                  <th className="py-2 pr-3">Station</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Progress</th>
                  <th className="py-2 pr-3">Notes / Error</th>
                  <th className="py-2 pr-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paleBlue/10">
                {(tasks?.items || []).map((t) => (
                  <tr key={t.id}>
                    <td className="py-2 pr-3 font-mono text-sagaWhite">{t.batch_id || "—"}</td>
                    <td className="py-2 pr-3 text-iceBlue">Vanara #{t.station_index}</td>
                    <td className="py-2 pr-3">
                      <StatusChip
                        label={t.status}
                        tone={t.status === "completed" ? "success" : t.status === "failed" ? "error" : "pending"}
                      />
                    </td>
                    <td className="py-2 pr-3 tabular-nums text-iceBlue">{t.progress_pct}%</td>
                    <td className="py-2 pr-3 text-iceBlue/80">{t.error_message || t.result?.filename || "OK"}</td>
                    <td className="py-2 pr-3">
                      <div className="flex gap-1.5">
                        {t.document_id && (
                          <button
                            type="button"
                            onClick={() => handleTaskAction(t.id, "retry")}
                            className="inline-flex items-center gap-1 rounded border border-paleBlue/30 px-2 py-0.5 text-[11px] text-iceBlue hover:border-sagaGold"
                          >
                            <RotateCcw className="h-3 w-3" /> Retry
                          </button>
                        )}
                        {t.status !== "completed" && t.status !== "cancelled" && (
                          <button
                            type="button"
                            onClick={() => handleTaskAction(t.id, "cancel")}
                            className="inline-flex items-center gap-1 rounded border border-rose-400/40 px-2 py-0.5 text-[11px] text-rose-200"
                          >
                            <XCircle className="h-3 w-3" /> Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassPanel>
      </div>
    </AppShell>
  );
}
