"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/services/api";
import { ModuleHeader } from "@/components/layout/ModuleHeader";

interface QCField {
  id: string;
  document_id: string;
  field_label: string;
  field_value: string;
  confidence: number;
  validation_status: string;
  validation_note: string;
  qc_status: string;
}

export default function DataExtractionPage() {
  const { data: fields } = useQuery({
    queryKey: ["qc-queue"],
    queryFn: () => apiFetch<QCField[]>("/qc/queue"),
  });

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Data Extraction Matrix"
        subtitle="Jerry Mouse extracts structured commercial exposure fields with page coordinates and cross-document checks."
        franchise="Tom & Jerry"
        characterName="Jerry Mouse"
        state="discovering"
      />
      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
              <th className="pb-3 font-semibold">Field</th>
              <th className="pb-3 font-semibold">Extracted Value</th>
              <th className="pb-3 font-semibold">Confidence</th>
              <th className="pb-3 font-semibold">Validation</th>
              <th className="pb-3 font-semibold">QC Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {(fields || []).map((f) => (
              <tr key={f.id}>
                <td className="py-3 font-semibold">{f.field_label}</td>
                <td className="py-3 font-mono text-indigo-400">{f.field_value}</td>
                <td className="py-3 font-mono">{Math.round(f.confidence * 100)}%</td>
                <td className="py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      f.validation_status === "discrepancy"
                        ? "bg-rose-500/20 text-rose-400"
                        : f.validation_status === "warning"
                        ? "bg-amber-500/20 text-amber-400"
                        : "bg-emerald-500/20 text-emerald-400"
                    }`}
                  >
                    {f.validation_status}
                  </span>
                </td>
                <td className="py-3 capitalize">{f.qc_status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
