"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, FileUp, RotateCcw, ShieldAlert, XCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ConfidenceBar, GlassPanel, StatusChip } from "@/design-system/components";
import { audioController } from "@/animations/AudioController";
import { apiFetch, getApiBase } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function IndividualUploadPage() {
  const { token, activeWorkspaceId, setScenario, triggerCharacterArc } = useSagaStore();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submissionId, setSubmissionId] = useState("");
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<any>(null);
  const [abortCtrl, setAbortCtrl] = useState<AbortController | null>(null);

  const { data: subs } = useQuery({
    queryKey: ["submissions-select"],
    queryFn: () => apiFetch<{ items: any[] }>("/submissions"),
  });

  const { data: history, refetch: refetchHistory } = useQuery({
    queryKey: ["upload-history"],
    queryFn: () => apiFetch<{ items: any[] }>("/documents?page_size=8"),
  });

  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select a PDF, PNG, JPEG, TIFF, TXT, CSV, or JSON document.");
      return;
    }
    if (selectedFile.size > 25 * 1024 * 1024) {
      setError("File exceeds 25 MB maximum upload limit.");
      setScenario("FAILURE", "hanuman", "concerned", "File size exceeds 25 MB guardrail.");
      return;
    }

    setError("");
    setResult(null);
    setUploading(true);
    setProgress(15);
    setScenario("ACTION_STARTED", "hanuman", "curious", `Hanuman receives ${selectedFile.name}...`);
    audioController.playTone("servo");

    const ctrl = new AbortController();
    setAbortCtrl(ctrl);

    try {
      const form = new FormData();
      form.append("file", selectedFile);
      if (submissionId) form.append("submission_id", submissionId);
      if (activeWorkspaceId) form.append("workspace_id", activeWorkspaceId);
      if (notes) form.append("notes", notes);

      setScenario("PROCESSING", "hanuman", "focused", "Validating, storing, running OCR, classifying, and extracting...");
      setProgress(55);

      const resp = await fetch(`${getApiBase()}/documents/upload`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
        signal: ctrl.signal,
      });
      const body = await resp.json();
      if (!resp.ok) {
        throw new Error(body?.detail || `Upload failed (${resp.status})`);
      }

      setProgress(100);
      setResult(body);
      setScenario("SUCCESS", "hanuman", "celebrating", `Stored and processed ${body.document.original_filename}.`);
      triggerCharacterArc({
        characterId: "hanuman",
        actionLabel: `Processed ${body.document.original_filename} (${body.document.page_count} pg)`,
        xpGained: 60,
        questId: "hanuman_intake",
      });
      audioController.playTone("success");
      refetchHistory();
    } catch (err: any) {
      if (err?.name === "AbortError") {
        setScenario("CANCELLED", "hanuman", "neutral", "Upload cancelled by operator.");
        setError("Upload cancelled.");
      } else {
        setScenario("FAILURE", "hanuman", "concerned", err?.message || "Upload failed.");
        setError(err?.message || "Upload failed.");
        audioController.playTone("error");
      }
      setProgress(0);
    } finally {
      setUploading(false);
      setAbortCtrl(null);
    }
  };

  return (
    <AppShell
      title="Hanuman's Document Reception Sanctuary"
      description="Upload individual commercial insurance documents with real format validation, SHA-256 duplicate detection, and immediate intelligence extraction."
    >
      <div className="grid gap-4 lg:grid-cols-12">
        <GlassPanel className="lg:col-span-7" title="Upload & Intelligence Intake">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) {
                setSelectedFile(f);
                setError("");
                setScenario("READY", "hanuman", "curious", `Document staged: ${f.name}`);
              }
            }}
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-paleBlue/35 bg-midnight/50 p-8 text-center transition hover:border-sagaGold/70"
          >
            <FileUp className="mb-3 h-10 w-10 text-sagaGold" />
            <p className="text-sm font-medium text-sagaWhite">
              {selectedFile ? selectedFile.name : "Drag & drop an insurance document here, or choose a file"}
            </p>
            <p className="mt-1 text-xs text-iceBlue/75">
              Supported: PDF, PNG, JPEG, TIFF, TXT, CSV, JSON · Max 25 MB
            </p>
            <input
              type="file"
              aria-label="Choose document to upload"
              accept=".pdf,.png,.jpg,.jpeg,.tiff,.tif,.txt,.csv,.json"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setSelectedFile(f);
                setError("");
              }}
              className="mt-4 text-xs text-iceBlue file:mr-3 file:rounded-lg file:border-0 file:bg-electricBlue file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sagaWhite"
            />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-iceBlue">Associate with Submission (Optional)</label>
              <select
                value={submissionId}
                onChange={(e) => setSubmissionId(e.target.value)}
                className="w-full rounded-xl border border-paleBlue/25 bg-midnight/75 px-3 py-2 text-xs text-sagaWhite"
              >
                <option value="">Standalone Intake Document</option>
                {(subs?.items || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.submission_number} — {s.insured_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-iceBlue">Intake Notes</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Broker revised SOV schedule"
                className="w-full rounded-xl border border-paleBlue/25 bg-midnight/75 px-3 py-2 text-xs text-sagaWhite"
              />
            </div>
          </div>

          {progress > 0 && (
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-xs text-iceBlue">
                <span>Ingestion &amp; Intelligence Progress</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-midnight">
                <div className="h-full bg-sagaGold transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {error && (
            <div role="alert" className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-rose-500/45 bg-rose-500/15 p-3 text-xs text-rose-200">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={handleUpload}
                className="inline-flex items-center gap-1 rounded bg-rose-500/30 px-2 py-1 text-xs"
              >
                <RotateCcw className="h-3 w-3" /> Retry
              </button>
            </div>
          )}

          {result && (
            <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Document Verified &amp; Processed
                </span>
                <Link
                  href={`/workspace/${result.document.id}`}
                  className="rounded-lg bg-emerald-500/25 px-3 py-1 font-semibold text-emerald-100 hover:bg-emerald-500/40"
                >
                  Open in 3-Panel Workspace
                </Link>
              </div>
              <div className="mt-2 grid gap-2 text-iceBlue sm:grid-cols-3">
                <div>Category: <strong className="text-sagaWhite">{result.document.category_code}</strong></div>
                <div>Pages: <strong className="text-sagaWhite">{result.document.page_count}</strong></div>
                <div>OCR: <strong className="text-sagaWhite">{result.document.ocr_status}</strong></div>
              </div>
              {result.duplicate_warning && (
                <div className="mt-2 rounded-lg border border-amber-400/50 bg-amber-500/15 p-2 text-amber-200">
                  Duplicate SHA-256 Warning: Matches existing file <strong>{result.duplicate_of}</strong>. Review in Jatayu&apos;s Watchtower.
                </div>
              )}
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={uploading || !selectedFile}
              onClick={handleUpload}
              className="rounded-xl border border-sagaGold/60 bg-electricBlue px-5 py-2.5 text-xs font-semibold text-sagaWhite hover:bg-sapphire disabled:opacity-50"
            >
              {uploading ? "Processing Document..." : "Submit to Hanuman Sanctuary"}
            </button>
            {uploading && abortCtrl && (
              <button
                type="button"
                onClick={() => abortCtrl.abort()}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-400/50 px-4 py-2.5 text-xs text-rose-200"
              >
                <XCircle className="h-3.5 w-3.5" /> Cancel
              </button>
            )}
          </div>
        </GlassPanel>

        <GlassPanel className="lg:col-span-5" title="Recent Upload History">
          <div className="space-y-2.5">
            {(history?.items || []).map((doc) => (
              <Link
                key={doc.id}
                href={`/workspace/${doc.id}`}
                className="block rounded-xl border border-paleBlue/15 bg-midnight/50 p-3 text-xs hover:border-sagaGold/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-sagaWhite">{doc.original_filename}</span>
                  <StatusChip label={doc.category_code} tone="info" />
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <ConfidenceBar value={doc.classification_confidence} />
                  <span className="text-[11px] text-paleBlue">{doc.page_count} pg(s)</span>
                </div>
              </Link>
            ))}
          </div>
        </GlassPanel>
      </div>
    </AppShell>
  );
}
