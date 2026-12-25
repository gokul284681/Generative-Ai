"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, RefreshCw, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ConfidenceBar, GlassPanel, SkeletonBlock, StatusChip } from "@/design-system/components";
import { ThreePanelWorkspace } from "@/features/ThreePanelWorkspace";
import { apiFetch } from "@/services/api";

export default function RepositoryPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [viewMode, setViewMode] = useState<"workspace" | "table">("workspace");

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["repo-docs", search, category],
    queryFn: () => {
      const qs = new URLSearchParams({ page_size: "50" });
      if (search) qs.set("search", search);
      if (category) qs.set("category", category);
      return apiFetch<{ total: number; items: any[] }>(`/documents?${qs.toString()}`);
    },
  });

  return (
    <AppShell
      title="Jambavan's Royal Archive & Three-Panel Workspace"
      description="Browse all commercial insurance documents, version provenance, and inspect extracted fields grounded in real page evidence."
      actions={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === "workspace" ? "table" : "workspace")}
            className="rounded-lg border border-sagaGold/55 bg-royalIndigo/70 px-3 py-1.5 text-xs font-medium text-sagaGold"
          >
            {viewMode === "workspace" ? "Switch to Repository Table" : "Switch to 3-Panel Workspace"}
          </button>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1 rounded-lg border border-paleBlue/25 px-3 py-1.5 text-xs text-iceBlue"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      }
    >
      {viewMode === "workspace" ? (
        <ThreePanelWorkspace />
      ) : (
        <GlassPanel
          title={`Document Repository (${data?.total ?? 0})`}
          rightSlot={
            <div className="flex gap-2">
              <div className="flex items-center gap-1.5 rounded-lg border border-paleBlue/25 bg-midnight/70 px-2.5 py-1">
                <Search className="h-3.5 w-3.5 text-paleBlue" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search filename..."
                  className="bg-transparent text-xs text-sagaWhite outline-none"
                />
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-lg border border-paleBlue/25 bg-midnight/70 px-2.5 py-1 text-xs text-iceBlue"
              >
                <option value="">All Categories</option>
                <option value="applications">Applications</option>
                <option value="policies">Policies</option>
                <option value="schedules">Schedules</option>
                <option value="loss_runs">Loss Runs</option>
              </select>
            </div>
          }
        >
          {isLoading ? (
            <SkeletonBlock rows={5} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-paleBlue/15 text-paleBlue">
                    <th className="py-2 pr-3">Document</th>
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 pr-3">Confidence</th>
                    <th className="py-2 pr-3">OCR</th>
                    <th className="py-2 pr-3">Pages</th>
                    <th className="py-2 pr-3">Retention</th>
                    <th className="py-2 pr-3">Workspace</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-paleBlue/10">
                  {(data?.items || []).map((d) => (
                    <tr key={d.id} className="hover:bg-royalIndigo/25">
                      <td className="py-2.5 pr-3 font-medium text-sagaWhite">
                        {d.original_filename}
                        {d.is_demo && (
                          <span className="ml-1.5 rounded bg-sagaGold/20 px-1.5 py-0.5 text-[10px] text-sagaGold">
                            DEMO
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 capitalize text-iceBlue">{d.category_code.replace("_", " ")}</td>
                      <td className="py-2.5 pr-3">
                        <ConfidenceBar value={d.classification_confidence} />
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusChip label={d.ocr_status} tone={d.ocr_status === "completed" ? "success" : "warning"} />
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums text-iceBlue">{d.page_count}</td>
                      <td className="py-2.5 pr-3 text-iceBlue/75">{d.retention_policy}</td>
                      <td className="py-2.5 pr-3">
                        <Link
                          href={`/workspace/${d.id}`}
                          className="inline-flex items-center gap-1 text-sagaGold hover:underline"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassPanel>
      )}
    </AppShell>
  );
}
