"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { FileSearch } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ConfidenceBar, GlassPanel, StatusChip } from "@/design-system/components";
import { apiFetch } from "@/services/api";

export default function ExtractionPage() {
  const [selectedDocId, setSelectedDocId] = useState("");

  const { data: docs } = useQuery({
    queryKey: ["ext-docs"],
    queryFn: async () => {
      const res = await apiFetch<{ items: any[] }>("/documents?page_size=50");
      if (!selectedDocId && res.items.length > 0) setSelectedDocId(res.items[0].id);
      return res;
    },
  });

  const { data: detail } = useQuery({
    queryKey: ["ext-detail", selectedDocId],
    enabled: Boolean(selectedDocId),
    queryFn: () => apiFetch<any>(`/documents/${selectedDocId}`),
  });

  return (
    <AppShell
      title="Hanuman Intelligence Chamber (Data Extraction)"
      description="17 configurable commercial insurance fields with normalized values, confidence scores, source page, and evidence snippets."
      actions={
        selectedDocId && (
          <Link
            href={`/workspace/${selectedDocId}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sagaGold/60 bg-electricBlue px-3 py-1.5 text-xs font-semibold text-sagaWhite"
          >
            <FileSearch className="h-3.5 w-3.5" /> Highlight in 3-Panel Viewer
          </Link>
        )
      }
    >
      <div className="space-y-4">
        <GlassPanel title="Select Extracted Document">
          <div className="flex flex-wrap gap-2">
            {(docs?.items || []).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedDocId(d.id)}
                className={`rounded-xl border px-3 py-2 text-xs ${
                  selectedDocId === d.id
                    ? "border-sagaGold bg-electricBlue/40 font-semibold text-sagaWhite"
                    : "border-paleBlue/25 bg-midnight/60 text-iceBlue"
                }`}
              >
                {d.original_filename}
              </button>
            ))}
          </div>
        </GlassPanel>

        <GlassPanel title={`Extracted Fields (${detail?.fields?.length || 0})`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-paleBlue/15 text-paleBlue">
                  <th className="py-2 pr-3">Field</th>
                  <th className="py-2 pr-3">Extracted Value</th>
                  <th className="py-2 pr-3">Normalized</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Confidence</th>
                  <th className="py-2 pr-3">Page / Coords</th>
                  <th className="py-2 pr-3">Evidence Snippet</th>
                  <th className="py-2 pr-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paleBlue/10">
                {(detail?.fields || []).map((f: any) => (
                  <tr key={f.id}>
                    <td className="py-2.5 pr-3 font-medium text-sagaWhite">{f.field_label}</td>
                    <td className="py-2.5 pr-3 font-mono text-sagaGold">{f.field_value}</td>
                    <td className="py-2.5 pr-3 font-mono text-iceBlue">{f.normalized_value}</td>
                    <td className="py-2.5 pr-3 text-paleBlue">{f.field_type}</td>
                    <td className="py-2.5 pr-3"><ConfidenceBar value={f.confidence} /></td>
                    <td className="py-2.5 pr-3 text-iceBlue">
                      Pg {f.source_page} {f.bbox ? `(${f.bbox.x},${f.bbox.y})` : ""}
                    </td>
                    <td className="max-w-xs truncate py-2.5 pr-3 font-mono text-[11px] text-iceBlue/75">
                      {f.evidence_text}
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusChip
                        label={f.review_status}
                        tone={f.review_status === "human_corrected" ? "gold" : "success"}
                      />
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
