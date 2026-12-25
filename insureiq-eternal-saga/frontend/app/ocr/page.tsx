"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RotateCcw, ScanText, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ConfidenceBar, GlassPanel, StatusChip } from "@/design-system/components";
import { apiFetch } from "@/services/api";
import { useSagaStore } from "@/stores/useSagaStore";

export default function OcrPage() {
  const { setScenario } = useSagaStore();
  const [selectedDocId, setSelectedDocId] = useState("");
  const [searchText, setSearchText] = useState("");

  const { data: docs } = useQuery({
    queryKey: ["ocr-docs"],
    queryFn: async () => {
      const res = await apiFetch<{ items: any[] }>("/documents?page_size=50");
      if (!selectedDocId && res.items.length > 0) setSelectedDocId(res.items[0].id);
      return res;
    },
  });

  const { data: detail, refetch } = useQuery({
    queryKey: ["ocr-detail", selectedDocId],
    enabled: Boolean(selectedDocId),
    queryFn: () => apiFetch<any>(`/documents/${selectedDocId}`),
  });

  const rerunOcr = async () => {
    if (!selectedDocId) return;
    setScenario("PROCESSING", "hanuman", "focused", "Scanning pages in Celestial Script Scanner...");
    await apiFetch(`/documents/${selectedDocId}/reprocess`, { method: "POST" });
    await refetch();
    setScenario("SUCCESS", "hanuman", "celebrating", "Page-by-page text layer updated.");
  };

  return (
    <AppShell
      title="Celestial Script Scanner (OCR)"
      description="Inspect page-by-page extracted text, OCR confidence, quality flags, and text search across documents."
    >
      <div className="grid gap-4 lg:grid-cols-12">
        <GlassPanel className="lg:col-span-4" title="Documents">
          <div className="space-y-2">
            {(docs?.items || []).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedDocId(d.id)}
                className={`w-full rounded-xl border p-3 text-left text-xs ${
                  selectedDocId === d.id
                    ? "border-sagaGold bg-electricBlue/35 text-sagaWhite"
                    : "border-paleBlue/20 bg-midnight/50 text-iceBlue"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold">{d.original_filename}</span>
                  <StatusChip label={d.ocr_status} tone={d.ocr_status === "completed" ? "success" : "warning"} />
                </div>
                <div className="mt-1 text-[11px] text-paleBlue">{d.page_count} page(s)</div>
              </button>
            ))}
          </div>
        </GlassPanel>

        <GlassPanel
          className="lg:col-span-8"
          title={detail?.document?.original_filename || "Select a document"}
          rightSlot={
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-lg border border-paleBlue/25 bg-midnight/70 px-2.5 py-1">
                <Search className="h-3.5 w-3.5 text-paleBlue" />
                <input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Highlight text..."
                  className="bg-transparent text-xs text-sagaWhite outline-none"
                />
              </div>
              <button
                type="button"
                onClick={rerunOcr}
                className="inline-flex items-center gap-1 rounded-lg bg-electricBlue px-3 py-1.5 text-xs font-semibold text-sagaWhite"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Re-Scan Pages
              </button>
            </div>
          }
        >
          <div className="space-y-4">
            {(detail?.pages || []).map((pg: any) => (
              <div key={pg.id} className="rounded-xl border border-paleBlue/20 bg-midnight/65 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-paleBlue/15 pb-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-sagaGold">
                    <ScanText className="h-4 w-4" /> Page {pg.page_number}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-paleBlue">Engine: {pg.ocr_engine}</span>
                    <StatusChip label={pg.quality_flag} tone={pg.quality_flag === "good" ? "success" : "warning"} />
                    <ConfidenceBar value={pg.ocr_confidence} />
                  </div>
                </div>
                <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-iceBlue">
                  {pg.ocr_text}
                </pre>
                {searchText && pg.ocr_text.toLowerCase().includes(searchText.toLowerCase()) && (
                  <div className="mt-2 text-[11px] text-emerald-300">Match found on Page {pg.page_number}</div>
                )}
              </div>
            ))}
          </div>
        </GlassPanel>
      </div>
    </AppShell>
  );
}
