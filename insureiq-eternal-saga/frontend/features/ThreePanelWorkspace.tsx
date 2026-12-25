"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Check,
  Download,
  Edit3,
  Eye,
  FileText,
  Maximize2,
  RotateCw,
  Search,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { ConfidenceBar, GlassPanel, SkeletonBlock, StatusChip } from "@/design-system/components";
import { PdfCanvasViewer } from "@/features/PdfCanvasViewer";
import { audioController } from "@/animations/AudioController";
import { apiFetch, documentDownloadUrl } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export function ThreePanelWorkspace({ initialDocId }: { initialDocId?: string }) {
  const { setScenario, triggerCharacterArc } = useSagaStore();
  const [selectedDocId, setSelectedDocId] = useState<string>(initialDocId || "");
  const [docSearch, setDocSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [leftCollapsed, setLeftCollapsed] = useState(false);

  const [activePage, setActivePage] = useState(1);
  const [zoom, setZoom] = useState(1.0);
  const [rotation, setRotation] = useState(0);
  const [viewerMode, setViewerMode] = useState<"canvas" | "annotated" | "pdf">("canvas");
  const [ocrSearch, setOcrSearch] = useState("");
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);

  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [editReason, setEditReason] = useState("Verified against source page");
  const [saving, setSaving] = useState(false);

  const { data: listData } = useQuery({
    queryKey: ["workspace-docs", docSearch, categoryFilter],
    queryFn: async () => {
      const qs = new URLSearchParams({ page_size: "50" });
      if (docSearch) qs.set("search", docSearch);
      if (categoryFilter) qs.set("category", categoryFilter);
      const res = await apiFetch<{ items: any[] }>(`/documents?${qs.toString()}`);
      if (!selectedDocId && res.items.length > 0) {
        setSelectedDocId(res.items[0].id);
      }
      return res;
    },
  });

  const { data: detail, isLoading: detailLoading, refetch: refetchDetail } = useQuery({
    queryKey: ["workspace-doc-detail", selectedDocId],
    enabled: Boolean(selectedDocId),
    queryFn: () => apiFetch<any>(`/documents/${selectedDocId}`),
  });

  const doc = detail?.document;
  const pages: any[] = detail?.pages || [];
  const fields: any[] = detail?.fields || [];
  const currentPageObj = useMemo(
    () => pages.find((p) => p.page_number === activePage) || pages[0],
    [pages, activePage]
  );
  const selectedField = useMemo(
    () => fields.find((f) => f.id === selectedFieldId) || null,
    [fields, selectedFieldId]
  );

  const selectField = (field: any) => {
    setSelectedFieldId(field.id);
    if (field.source_page) {
      setActivePage(field.source_page);
    }
    setViewerMode(doc?.mime_type === "application/pdf" ? "canvas" : "annotated");
    setScenario("READY", "hanuman", "explaining", `Inspecting ${field.field_label} on page ${field.source_page}.`);
    triggerCharacterArc({
      characterId: "hanuman",
      actionLabel: `PDF Canvas Evidence Focus · ${field.field_label} (Page ${field.source_page})`,
      xpGained: 35,
      questId: "evidence_focus",
    });
    audioController.playTone("click");
  };

  const saveCorrection = async (fieldId: string) => {
    setSaving(true);
    setScenario("PROCESSING", "lakshmana", "focused", "Persisting verified field correction to Akashic Audit...");
    try {
      await apiFetch(`/documents/${selectedDocId}/fields/${fieldId}`, {
        method: "PATCH",
        body: JSON.stringify({ field_value: editValue, reason: editReason }),
      });
      setEditingFieldId(null);
      await refetchDetail();
      setScenario("SUCCESS", "lakshmana", "celebrating", "Field correction saved and audited.");
      triggerCharacterArc({
        characterId: "lakshmana",
        actionLabel: "Verified Field Correction Logged to Akashic Audit",
        xpGained: 50,
        questId: "lakshmana_audit",
      });
      audioController.playTone("success");
    } catch {
      setScenario("FAILURE", "lakshmana", "concerned", "Unable to save field correction.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* LEFT PANEL: Document Navigation */}
      <GlassPanel
        className={`min-w-0 ${leftCollapsed ? "lg:col-span-2" : "lg:col-span-3"}`}
        title={leftCollapsed ? undefined : "Archive Navigator"}
        rightSlot={
          <button
            type="button"
            onClick={() => setLeftCollapsed(!leftCollapsed)}
            className="rounded border border-paleBlue/25 px-2 py-0.5 text-[11px] text-iceBlue"
          >
            {leftCollapsed ? "Expand" : "Collapse"}
          </button>
        }
      >
        {!leftCollapsed && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 rounded-lg border border-paleBlue/25 bg-midnight/70 px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-paleBlue" />
              <input
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Search documents..."
                className="w-full bg-transparent text-xs text-sagaWhite outline-none"
              />
            </div>

            <select
              aria-label="Filter documents by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-lg border border-paleBlue/25 bg-midnight/70 px-2.5 py-1.5 text-xs text-iceBlue"
            >
              <option value="">All Categories</option>
              <option value="applications">Applications</option>
              <option value="policies">Policies</option>
              <option value="schedules">Schedules</option>
              <option value="loss_runs">Loss Runs</option>
              <option value="inspection_reports">Inspection Reports</option>
            </select>

            <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
              {(listData?.items || []).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedDocId(item.id);
                    setActivePage(1);
                    setSelectedFieldId(null);
                  }}
                  className={`w-full rounded-xl border p-2.5 text-left text-xs transition ${
                    item.id === selectedDocId
                      ? "border-sagaGold bg-electricBlue/35 text-sagaWhite"
                      : "border-paleBlue/15 bg-midnight/50 text-iceBlue hover:border-paleBlue/45"
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-medium">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-sagaGold" />
                    <span className="truncate">{item.original_filename}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-paleBlue">
                    <span className="capitalize">{item.category_code.replace("_", " ")}</span>
                    <span>{item.page_count} pg</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Page Thumbnails */}
            {pages.length > 0 && (
              <div className="border-t border-paleBlue/15 pt-3">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-paleBlue">
                  Page Thumbnails
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {pages.map((p) => (
                    <button
                      key={p.page_number}
                      type="button"
                      onClick={() => setActivePage(p.page_number)}
                      className={`rounded-lg border p-2 text-center text-[11px] ${
                        activePage === p.page_number
                          ? "border-sagaGold bg-sagaGold/20 font-semibold text-sagaGold"
                          : "border-paleBlue/20 bg-midnight/60 text-iceBlue"
                      }`}
                    >
                      Pg {p.page_number}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </GlassPanel>

      {/* CENTRE PANEL: Real Document Viewer + Evidence Highlighting */}
      <GlassPanel
        className={`min-w-0 ${leftCollapsed ? "lg:col-span-6" : "lg:col-span-5"}`}
        title={doc ? doc.original_filename : "Document Viewer"}
        subtitle={doc ? `Category: ${doc.category_code} · SHA-256: ${doc.sha256_hash.slice(0, 12)}...` : "Select a document"}
        rightSlot={
          doc && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setViewerMode((m) => (m === "canvas" ? "annotated" : m === "annotated" ? "pdf" : "canvas"))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-paleBlue/30 bg-midnight/70 px-2.5 py-1 text-[11px] text-iceBlue hover:border-sagaGold"
              >
                <Eye className="h-3 w-3" />
                {viewerMode === "canvas"
                  ? "Mode: PDF Canvas"
                  : viewerMode === "annotated"
                  ? "Mode: OCR Overlay"
                  : "Mode: Native Frame"}
              </button>
              <button type="button" onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))} aria-label="Zoom out" className="rounded border border-paleBlue/25 p-1 text-iceBlue">
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => setZoom(1.0)} aria-label="Fit to page" className="rounded border border-paleBlue/25 p-1 text-iceBlue">
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => setZoom((z) => Math.min(1.8, z + 0.15))} aria-label="Zoom in" className="rounded border border-paleBlue/25 p-1 text-iceBlue">
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)} aria-label="Rotate page" className="rounded border border-paleBlue/25 p-1 text-iceBlue">
                <RotateCw className="h-3.5 w-3.5" />
              </button>
              <a
                href={documentDownloadUrl(doc.id)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded border border-sagaGold/50 px-2 py-1 text-[11px] text-sagaGold"
              >
                <Download className="h-3 w-3" /> File
              </a>
            </div>
          )
        }
      >
        {detailLoading ? (
          <SkeletonBlock rows={8} />
        ) : !doc ? (
          <p className="text-xs text-iceBlue/75">Choose a document from the left navigator.</p>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activePage <= 1}
                  onClick={() => setActivePage((p) => Math.max(1, p - 1))}
                  className="rounded border border-paleBlue/25 px-2 py-1 text-iceBlue disabled:opacity-40"
                >
                  Prev
                </button>
                <span className="tabular-nums text-sagaWhite">
                  Page {activePage} of {pages.length || 1}
                </span>
                <button
                  type="button"
                  disabled={activePage >= pages.length}
                  onClick={() => setActivePage((p) => Math.min(pages.length, p + 1))}
                  className="rounded border border-paleBlue/25 px-2 py-1 text-iceBlue disabled:opacity-40"
                >
                  Next
                </button>
              </div>
              <input
                value={ocrSearch}
                onChange={(e) => setOcrSearch(e.target.value)}
                placeholder="Search OCR text on page..."
                className="rounded-lg border border-paleBlue/25 bg-midnight/70 px-2.5 py-1 text-xs text-sagaWhite"
              />
            </div>

            {viewerMode === "canvas" && doc.mime_type === "application/pdf" ? (
              <PdfCanvasViewer
                fileUrl={documentDownloadUrl(doc.id)}
                pageNumber={activePage}
                zoom={zoom}
                rotation={rotation}
                highlightBox={selectedField?.source_page === activePage ? selectedField?.bbox : null}
                highlightLabel={selectedField?.source_page === activePage ? selectedField?.field_label : undefined}
              />
            ) : viewerMode === "pdf" ? (
              doc.mime_type.startsWith("image/") ? (
                <div className="flex justify-center overflow-auto rounded-xl border border-paleBlue/20 bg-midnight/80 p-4">
                  <img
                    src={documentDownloadUrl(doc.id)}
                    alt={doc.original_filename}
                    style={{ transform: `scale(${zoom}) rotate(${rotation}deg)`, transformOrigin: "center" }}
                    className="max-h-[520px] rounded transition-transform"
                  />
                </div>
              ) : (
                <iframe
                  title={doc.original_filename}
                  src={documentDownloadUrl(doc.id)}
                  className="h-[520px] w-full rounded-xl border border-paleBlue/20 bg-white"
                />
              )
            ) : (
              <div className="max-h-[520px] overflow-auto rounded-xl border border-paleBlue/20 bg-midnight/85 p-4">
                <div
                  style={{
                    transform: `scale(${zoom}) rotate(${rotation}deg)`,
                    transformOrigin: "top left",
                  }}
                  className="space-y-1.5 rounded-lg border border-paleBlue/25 bg-sapphireDeep/80 p-5 font-mono text-xs text-sagaWhite"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-paleBlue/20 pb-2 text-[11px] text-paleBlue">
                    <span>Engine: {currentPageObj?.ocr_engine || "pypdf"}</span>
                    <span>OCR Confidence: {Math.round((currentPageObj?.ocr_confidence || 0) * 100)}%</span>
                  </div>
                  {(currentPageObj?.ocr_text || "No extractable text layer found on this page.").split("\n").map((line: string, idx: number) => {
                    const isEvidenceMatch =
                      selectedField &&
                      selectedField.source_page === activePage &&
                      selectedField.evidence_text &&
                      line.trim() === selectedField.evidence_text.trim();
                    const isSearchMatch = ocrSearch.trim() && line.toLowerCase().includes(ocrSearch.trim().toLowerCase());
                    return (
                      <div
                        key={idx}
                        className={`rounded px-2 py-1 leading-relaxed transition ${
                          isEvidenceMatch
                            ? "border border-sagaGold bg-sagaGold/25 font-semibold text-sagaWhite shadow"
                            : isSearchMatch
                            ? "bg-electricBlue/45 text-sagaWhite"
                            : "text-iceBlue/90"
                        }`}
                      >
                        <span className="mr-3 select-none text-[10px] text-paleBlue/50">{idx + 1}</span>
                        {line}
                      </div>
                    );
                  })}
                  {selectedField?.bbox && selectedField.source_page === activePage && (
                    <div className="mt-3 rounded-lg border border-sagaGold/45 bg-sagaGold/10 px-3 py-1.5 text-[11px] text-sagaGold">
                      Verified Source Coordinates (Page {selectedField.source_page}): x={selectedField.bbox.x}, y={selectedField.bbox.y}, w={selectedField.bbox.width}, h={selectedField.bbox.height}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </GlassPanel>

      {/* RIGHT PANEL: Intelligence, Evidence & Audited Inline Correction */}
      <GlassPanel
        className="min-w-0 overflow-x-hidden lg:col-span-4"
        title="Intelligence & Evidence"
        subtitle="Click any field to jump to its exact source page & highlight"
        rightSlot={
          doc && (
            <Link href={`/classification`} className="text-[11px] text-sagaGold hover:underline">
              History ({detail?.versions?.length || 1}v)
            </Link>
          )
        }
      >
        {fields.length === 0 ? (
          <p className="text-xs text-iceBlue/75">
            No structured fields extracted from this document yet. Check OCR quality or route to human review.
          </p>
        ) : (
          <div className="max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
            {fields.map((f) => {
              const active = f.id === selectedFieldId;
              const isEditing = editingFieldId === f.id;
              return (
                <div
                  key={f.id}
                  onClick={() => selectField(f)}
                  className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                    active
                      ? "border-sagaGold bg-royalIndigo/55"
                      : "border-paleBlue/20 bg-midnight/60 hover:border-paleBlue/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sagaWhite">{f.field_label}</span>
                    <StatusChip
                      label={f.review_status}
                      tone={f.review_status === "human_corrected" ? "gold" : f.validation_status === "valid" ? "success" : "warning"}
                    />
                  </div>

                  {isEditing ? (
                    <div className="mt-2 space-y-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="w-full rounded-lg border border-sagaGold/60 bg-midnight px-2.5 py-1.5 text-xs text-sagaWhite"
                      />
                      <input
                        value={editReason}
                        onChange={(e) => setEditReason(e.target.value)}
                        placeholder="Audit reason..."
                        className="w-full rounded-lg border border-paleBlue/30 bg-midnight px-2.5 py-1 text-[11px] text-iceBlue"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => saveCorrection(f.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white"
                        >
                          <Check className="h-3 w-3" /> Save &amp; Audit
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingFieldId(null)}
                          className="rounded-lg border border-paleBlue/30 px-2.5 py-1 text-[11px] text-iceBlue"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="font-mono text-sm text-sagaGold">{f.field_value}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingFieldId(f.id);
                          setEditValue(f.field_value);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-paleBlue/25 px-2 py-0.5 text-[11px] text-iceBlue hover:border-sagaGold"
                      >
                        <Edit3 className="h-3 w-3" /> Correct
                      </button>
                    </div>
                  )}

                  <div className="mt-2 flex items-center justify-between text-[11px] text-paleBlue">
                    <ConfidenceBar value={f.confidence} />
                    <span>Page {f.source_page}</span>
                  </div>
                  {f.evidence_text && (
                    <p className="mt-1.5 truncate rounded bg-midnight/70 px-2 py-1 font-mono text-[10px] text-iceBlue/80">
                      Evidence: {f.evidence_text}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
