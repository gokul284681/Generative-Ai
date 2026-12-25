"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/services/api";
import { ModuleHeader } from "@/components/layout/ModuleHeader";

interface DocItem {
  id: string;
  filename: string;
  category: string;
  classification_confidence: number;
  processing_status: string;
  is_duplicate: boolean;
}

export default function DocumentClassificationPage() {
  const { data: docs } = useQuery({
    queryKey: ["documents"],
    queryFn: () => apiFetch<DocItem[]>("/documents"),
  });

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Document Classification & Confidence"
        subtitle="Tom & Jerry classify incoming commercial insurance packages into ACORD 125/140, Loss Runs, SOVs, and Engineering Reports."
        franchise="Tom & Jerry"
        characterName="Tom Cat"
        state="searching"
      />
      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
              <th className="pb-3 font-semibold">Filename</th>
              <th className="pb-3 font-semibold">Detected Category</th>
              <th className="pb-3 font-semibold">Confidence</th>
              <th className="pb-3 font-semibold">Duplicate Check</th>
              <th className="pb-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {(docs || []).map((d) => (
              <tr key={d.id}>
                <td className="py-3 font-semibold">{d.filename}</td>
                <td className="py-3">{d.category}</td>
                <td className="py-3 font-mono text-emerald-500">
                  {Math.round(d.classification_confidence * 100)}%
                </td>
                <td className="py-3">
                  {d.is_duplicate ? (
                    <span className="rounded bg-rose-500/20 px-2 py-0.5 text-rose-400">Duplicate</span>
                  ) : (
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-400">Unique</span>
                  )}
                </td>
                <td className="py-3">
                  <Link href={`/documents/processing?doc=${d.id}`} className="text-amber-500 hover:underline">
                    Inspect →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
