"use client";

import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  RotateCw,
  Search,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { API_BASE, apiFetch } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";
import { ModuleHeader } from "@/components/layout/ModuleHeader";

interface ExtractedField {
  id: string;
  field_name: string;
  field_label: string;
  field_value: string;
  confidence: number;
  page_number: number;
  bbox: { x: number; y: number; w: number; h: number };
  validation_status: string;
  validation_note: string;
  qc_status: string;
  corrected_value: string | null;
  corrected_by: string | null;
}

interface DocItem {
  id: string;
  submission_id: string;
  filename: string;
  category: string;
  classification_confidence: number;
  processing_status: string;
  is_duplicate: boolean;
  page_count: number;
  ocr_text: string;
  extracted_fields: ExtractedField[];
}

export default function DocumentProcessingWorkspace() {
  const qc = useQueryClient();
  const { triggerReaction } = useAppStore();
  const { data: docs } = useQuery({
    queryKey: ["documents"],
    queryFn: () => apiFetch<DocItem[]>("/documents"),
  });

  const [searchDoc, setSearchDoc] = useState("");
  const [selectedDocId, setSelectedDocId] = useState<string>("");
  const [selectedFieldId, setSelectedFieldId] = useState<string>("");
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [viewerMode, setViewerMode] = useState<"evidence" | "pdf">("evidence");
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [correctionText, setCorrectionText] = useState("");
  const [ocrSearch, setOcrSearch] = useState("");

  useEffect(() => {
    if (docs && docs.length > 0 && !selectedDocId) {
      setSelectedDocId(docs[0].id);
      if (docs[0].extracted_fields.length > 0) {
        setSelectedFieldId(docs[0].extracted_fields[0].id);
      }
    }
  }, [docs, selectedDocId]);

  const activeDoc = (docs || []).find((d) => d.id === selectedDocId) || docs?.[0];
  const activeField = activeDoc?.extracted_fields.find((f) => f.id === selectedFieldId);

  const qcMutation = useMutation({
    mutationFn: ({
      fieldId,
      qc_status,
      corrected_value,
    }: {
      fieldId: string;
      qc_status: string;
      corrected_value?: string;
    }) =>
      apiFetch(`/qc/fields/${fieldId}`, {
        method: "PATCH",
        body: JSON.stringify({ qc_status, corrected_value }),
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      setEditingFieldId(null);
      triggerReaction({
        event: "evidence_verified",
        character: vars.qc_status === "verified" ? "Tom Cat" : "Jerry Mouse",
        franchise: "Tom & Jerry",
        state: "success",
        message: `Field marked as ${vars.qc_status} and logged to audit trail.`,
      });
    },
  });

  const filteredDocs = (docs || []).filter(
    (d) =>
      d.filename.toLowerCase().includes(searchDoc.toLowerCase()) ||
      d.category.toLowerCase().includes(searchDoc.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Document Processing Workspace"
        subtitle="Three-panel OCR, evidence bounding-box highlighting, and field verification (Tom & Jerry)."
        franchise="Tom & Jerry"
        characterName="Jerry Mouse"
        state={activeDoc?.processing_status === "discrepancy_flagged" ? "warning" : "searching"}
      />

      <div className="grid gap-4 lg:grid-cols-12">
        {/* LEFT PANEL: Document List & Search */}
        <section className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              1. Documents ({filteredDocs.length})
            </h2>
          </div>

          <div className="relative mb-3">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              value={searchDoc}
              onChange={(e) => setSearchDoc(e.target.value)}
              placeholder="Filter filename or category..."
              className="w-full rounded-xl border border-slate-300 bg-transparent py-1.5 pl-8 pr-3 text-xs dark:border-slate-700"
            />
          </div>

          <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
            {filteredDocs.map((d) => (
              <button
                key={d.id}
                onClick={() => {
                  setSelectedDocId(d.id);
                  setSelectedFieldId(d.extracted_fields[0]?.id || "");
                  triggerReaction({
                    event: "classification_started",
                    character: "Tom Cat",
                    franchise: "Tom & Jerry",
                    state: d.processing_status === "discrepancy_flagged" ? "warning" : "discovering",
                    message: `Inspecting ${d.filename} (${d.category}).`,
                  });
                }}
                className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                  activeDoc?.id === d.id
                    ? "border-amber-500 bg-amber-500/10"
                    : "border-slate-200/70 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
                }`}
              >
                <div className="truncate font-semibold">{d.filename}</div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {d.category}
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px]">
                  <span className="rounded bg-slate-200/70 px-1.5 py-0.5 dark:bg-slate-800">
                    {Math.round(d.classification_confidence * 100)}% conf
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-semibold ${
                      d.processing_status === "discrepancy_flagged"
                        ? "bg-rose-500/20 text-rose-400"
                        : d.is_duplicate
                        ? "bg-amber-500/20 text-amber-400"
                        : "bg-emerald-500/20 text-emerald-400"
                    }`}
                  >
                    {d.processing_status.replace(/_/g, " ")}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* CENTRE PANEL: Document Viewer with Evidence Bounding Boxes */}
        <section className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70 lg:col-span-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setViewerMode("evidence")}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  viewerMode === "evidence" ? "bg-amber-600 text-white" : "bg-slate-800 text-slate-300"
                }`}
              >
                Evidence Overlay
              </button>
              <button
                onClick={() => setViewerMode("pdf")}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  viewerMode === "pdf" ? "bg-amber-600 text-white" : "bg-slate-800 text-slate-300"
                }`}
              >
                Native PDF
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.1).toFixed(2)))}
                className="rounded-lg border border-slate-700 p-1.5 hover:bg-slate-800"
                title="Zoom Out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 font-mono text-[11px]">{Math.round(zoom * 100)}%</span>
              <button
                onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.1).toFixed(2)))}
                className="rounded-lg border border-slate-700 p-1.5 hover:bg-slate-800"
                title="Zoom In"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="rounded-lg border border-slate-700 p-1.5 hover:bg-slate-800"
                title="Rotate 90°"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mb-3">
            <input
              value={ocrSearch}
              onChange={(e) => setOcrSearch(e.target.value)}
              placeholder="Search OCR text inside document..."
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-slate-700"
            />
          </div>

          {activeDoc ? (
            viewerMode === "pdf" ? (
              <iframe
                src={`${API_BASE}/documents/${activeDoc.id}/content`}
                title={activeDoc.filename}
                className="h-[520px] w-full rounded-xl border border-slate-800 bg-white"
              />
            ) : (
              <div className="relative h-[520px] overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4">
                <div
                  className="relative mx-auto min-h-[460px] w-full max-w-lg rounded-lg bg-white p-6 text-slate-900 shadow-2xl transition-transform"
                  style={{
                    transform: `scale(${zoom}) rotate(${rotation}deg)`,
                    transformOrigin: "top center",
                  }}
                >
                  <div className="border-b border-slate-200 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    {activeDoc.category} • Page 1 / {activeDoc.page_count}
                  </div>
                  <div className="mt-3 text-sm font-bold text-slate-900">
                    {activeDoc.filename}
                  </div>
                  <p className="mt-3 whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-slate-700">
                    {ocrSearch
                      ? activeDoc.ocr_text
                          .split(new RegExp(`(${ocrSearch})`, "gi"))
                          .map((part, i) =>
                            part.toLowerCase() === ocrSearch.toLowerCase() ? (
                              <mark key={i} className="bg-yellow-300 px-0.5 text-slate-900">
                                {part}
                              </mark>
                            ) : (
                              part
                            )
                          )
                      : activeDoc.ocr_text}
                  </p>

                  {/* Interactive Evidence Bounding Boxes */}
                  {activeDoc.extracted_fields.map((fld) => {
                    const isSelected = fld.id === activeField?.id;
                    return (
                      <button
                        key={fld.id}
                        type="button"
                        onClick={() => setSelectedFieldId(fld.id)}
                        title={`${fld.field_label}: ${fld.field_value}`}
                        className={`absolute rounded border-2 text-left transition ${
                          isSelected
                            ? "border-amber-500 bg-amber-400/30 ring-2 ring-amber-400/50"
                            : fld.validation_status === "discrepancy"
                            ? "border-rose-500/70 bg-rose-400/15"
                            : "border-indigo-500/40 bg-indigo-400/10 hover:bg-indigo-400/20"
                        }`}
                        style={{
                          left: `${fld.bbox.x * 100}%`,
                          top: `${fld.bbox.y * 100}%`,
                          width: `${fld.bbox.w * 100}%`,
                          height: `${fld.bbox.h * 100}%`,
                        }}
                      >
                        {isSelected && (
                          <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-amber-500 px-1.5 py-0.5 text-[9px] font-bold text-slate-950">
                            {fld.field_label}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )
          ) : (
            <div className="flex h-64 items-center justify-center text-xs text-slate-400">
              Select a document to inspect.
            </div>
          )}
        </section>

        {/* RIGHT PANEL: Extracted Fields, Discrepancies & Human Corrections */}
        <section className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              3. Extracted Fields & QC
            </h2>
            <span className="text-[11px] text-amber-500">Click field to highlight source</span>
          </div>

          <div className="max-h-[560px] space-y-2.5 overflow-y-auto pr-1">
            {(activeDoc?.extracted_fields || []).map((fld) => {
              const selected = fld.id === activeField?.id;
              const isEditing = editingFieldId === fld.id;
              return (
                <div
                  key={fld.id}
                  onClick={() => setSelectedFieldId(fld.id)}
                  className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                    selected
                      ? "border-amber-500 bg-amber-500/10"
                      : "border-slate-200/80 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{fld.field_label}</span>
                    <span className="font-mono text-[11px] text-slate-400">
                      p.{fld.page_number} • {Math.round(fld.confidence * 100)}%
                    </span>
                  </div>

                  {isEditing ? (
                    <div className="mt-2 flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        value={correctionText}
                        onChange={(e) => setCorrectionText(e.target.value)}
                        className="flex-1 rounded-lg border border-amber-500 bg-slate-950 px-2 py-1 text-xs text-white"
                      />
                      <button
                        onClick={() =>
                          qcMutation.mutate({
                            fieldId: fld.id,
                            qc_status: "corrected",
                            corrected_value: correctionText,
                          })
                        }
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <div className="mt-1 font-mono text-sm font-bold text-indigo-400">
                      {fld.field_value}
                    </div>
                  )}

                  {fld.validation_note && (
                    <div
                      className={`mt-1.5 flex items-start gap-1.5 rounded-lg p-2 text-[11px] ${
                        fld.validation_status === "discrepancy"
                          ? "bg-rose-500/15 text-rose-400"
                          : fld.validation_status === "warning"
                          ? "bg-amber-500/15 text-amber-400"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800/70 dark:text-slate-300"
                      }`}
                    >
                      {fld.validation_status !== "valid" && (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{fld.validation_note}</span>
                    </div>
                  )}

                  <div className="mt-2 flex items-center justify-between border-t border-slate-200/60 pt-2 dark:border-slate-800">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400">
                      QC: {fld.qc_status}
                      {fld.corrected_by ? ` (${fld.corrected_by})` : ""}
                    </span>
                    <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => {
                          setEditingFieldId(fld.id);
                          setCorrectionText(fld.field_value);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2 py-1 text-[10px] hover:bg-slate-800"
                      >
                        <Edit3 className="h-3 w-3" /> Correct
                      </button>
                      <button
                        onClick={() =>
                          qcMutation.mutate({ fieldId: fld.id, qc_status: "verified" })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 px-2 py-1 text-[10px] font-semibold text-emerald-400 hover:bg-emerald-600/30"
                      >
                        <CheckCircle2 className="h-3 w-3" /> Verify
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
