"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FileUp, Layers, Sparkles } from "lucide-react";
import { apiFetch } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";

interface SubmissionLite {
  id: string;
  submission_number: string;
  insured_name: string;
}

interface UploadedDoc {
  id: string;
  filename: string;
  category: string;
  classification_confidence: number;
  is_duplicate: boolean;
  processing_status: string;
  extracted_fields: { id: string }[];
}

export function DocumentIntakePanel({ mode }: { mode: "single" | "batch" }) {
  const qc = useQueryClient();
  const { triggerReaction } = useAppStore();
  const { data: submissions } = useQuery({
    queryKey: ["submissions"],
    queryFn: () => apiFetch<SubmissionLite[]>("/submissions"),
  });

  const [selectedSub, setSelectedSub] = useState("sub_001");
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ uploaded_count: number; documents: UploadedDoc[] } | null>(null);
  const [error, setError] = useState("");

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!files.length) return;
    setUploading(true);
    setError("");
    triggerReaction({
      event: mode === "batch" ? "batch_upload_started" : "document_uploaded",
      character: mode === "batch" ? "Tom Cat" : "Jerry Mouse",
      franchise: "Tom & Jerry",
      state: "processing",
      message:
        mode === "batch"
          ? `Tom Cat is unpacking and validating ${files.length} batch file(s)...`
          : `Jerry Mouse is scanning ${files[0].name} for OCR and field extraction...`,
    });

    try {
      const form = new FormData();
      form.append("submission_id", selectedSub);
      files.forEach((f) => form.append("files", f));
      const res = await apiFetch<{ uploaded_count: number; documents: UploadedDoc[] }>(
        "/documents/upload",
        { method: "POST", body: form }
      );
      setResult(res);
      qc.invalidateQueries({ queryKey: ["documents"] });
      triggerReaction({
        event: "extraction_completed",
        character: "Jerry Mouse",
        franchise: "Tom & Jerry",
        state: "celebration",
        message: `Extraction complete! Processed ${res.uploaded_count} document(s) and indexed RAG chunks.`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
      triggerReaction({
        event: "validation_failed",
        character: "Tom Cat",
        franchise: "Tom & Jerry",
        state: "error",
        message: "Upload encountered an error. Check file format and permissions.",
      });
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      onSubmit={handleUpload}
      className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70"
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold">Target Submission</label>
          <select
            value={selectedSub}
            onChange={(e) => setSelectedSub(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {(submissions || []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.submission_number} — {s.insured_name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold">
            {mode === "batch" ? "Select ZIP Archive or Multiple Files" : "Select Commercial Document (PDF, TXT, CSV, PNG)"}
          </label>
          <input
            type="file"
            multiple={mode === "batch"}
            accept={mode === "batch" ? ".zip,.pdf,.txt,.csv,.json,.png,.jpg" : ".pdf,.txt,.csv,.json,.png,.jpg"}
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
            className="w-full rounded-xl border border-dashed border-amber-500/50 bg-amber-500/5 p-2 text-xs"
          />
        </div>
      </div>

      {files.length > 0 && (
        <div className="rounded-xl bg-slate-100 p-3 text-xs dark:bg-slate-950">
          <div className="font-semibold">Queued Files ({files.length}):</div>
          <ul className="mt-1 space-y-1 text-slate-600 dark:text-slate-400">
            {files.map((f) => (
              <li key={f.name}>• {f.name} ({Math.round(f.size / 1024)} KB)</li>
            ))}
          </ul>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-400">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          Auto-runs SHA-256 duplicate detection, classification, OCR & bounding-box extraction
        </span>
        <button
          type="submit"
          disabled={uploading || files.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-amber-500 disabled:opacity-50"
        >
          {mode === "batch" ? <Layers className="h-4 w-4" /> : <FileUp className="h-4 w-4" />}
          {uploading ? "Processing..." : mode === "batch" ? "Ingest Batch / ZIP" : "Upload & Extract"}
        </button>
      </div>

      {result && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
          <div className="flex items-center gap-2 font-bold text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Successfully ingested {result.uploaded_count} document(s)
          </div>
          <div className="mt-2 space-y-2">
            {result.documents.map((d) => (
              <div
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950/50 p-2.5"
              >
                <div>
                  <span className="font-semibold text-white">{d.filename}</span>
                  <span className="ml-2 text-slate-400">
                    → {d.category} ({Math.round(d.classification_confidence * 100)}%)
                  </span>
                  {d.is_duplicate && (
                    <span className="ml-2 rounded bg-rose-500/20 px-1.5 py-0.5 text-rose-400">
                      Duplicate Detected
                    </span>
                  )}
                </div>
                <Link
                  href={`/documents/processing?doc=${d.id}`}
                  className="font-semibold text-amber-400 hover:underline"
                >
                  Open in 3-Panel Viewer →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
