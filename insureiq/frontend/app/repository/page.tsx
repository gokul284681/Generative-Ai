"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Download, FolderArchive, Search } from "lucide-react";
import { API_BASE, apiFetch } from "@/services/api";
import { ModuleHeader } from "@/components/layout/ModuleHeader";

interface DocItem {
  id: string;
  submission_id: string;
  filename: string;
  category: string;
  file_size: number;
  sha256_hash: string;
  is_duplicate: boolean;
  created_at: string;
}

export default function RepositoryPage() {
  const { data: docs } = useQuery({
    queryKey: ["documents"],
    queryFn: () => apiFetch<DocItem[]>("/documents"),
  });
  const [q, setQ] = useState("");

  const filtered = (docs || []).filter(
    (d) =>
      d.filename.toLowerCase().includes(q.toLowerCase()) ||
      d.category.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Document Repository Vault"
        subtitle="Spike Bulldog & Tyke Bulldog supervise immutable document retention, SHA-256 lineage, and archival retrieval."
        franchise="Tom & Jerry"
        characterName="Spike Bulldog"
        state="idle"
      />

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search repository by filename or category..."
          className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((d) => (
          <div
            key={d.id}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderArchive className="h-4 w-4 text-amber-500" />
                <span className="truncate text-sm font-bold">{d.filename}</span>
              </div>
              {d.is_duplicate && (
                <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-400">
                  Duplicate
                </span>
              )}
            </div>
            <div className="mt-1 text-xs text-slate-500">{d.category}</div>
            <div className="mt-2 truncate font-mono text-[10px] text-slate-400">
              SHA-256: {d.sha256_hash.slice(0, 24)}...
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs dark:border-slate-800">
              <Link href={`/documents/processing?doc=${d.id}`} className="font-semibold text-amber-500 hover:underline">
                Open Viewer
              </Link>
              <a
                href={`${API_BASE}/documents/${d.id}/content`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
