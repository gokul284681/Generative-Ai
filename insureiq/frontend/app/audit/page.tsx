"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { apiFetch } from "@/services/api";
import { ModuleHeader } from "@/components/layout/ModuleHeader";

interface AuditRow {
  id: string;
  actor_name: string;
  actor_type: string;
  action: string;
  resource_type: string;
  resource_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

export default function AuditPage() {
  const { data: logs } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: () => apiFetch<AuditRow[]>("/platform/audit"),
  });
  const [actorFilter, setActorFilter] = useState("all");

  const filtered = (logs || []).filter(
    (l) => actorFilter === "all" || l.actor_type === actorFilter
  );

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Immutable Audit Trail & Compliance"
        subtitle="Uncle & Captain Black record every human underwriting decision, QC verification, RAG query, and AI agent execution."
        franchise="Jackie Chan Adventures"
        characterName="Uncle"
        state="idle"
      />

      <div className="flex gap-2">
        {["all", "human", "ai_agent"].map((t) => (
          <button
            key={t}
            onClick={() => setActorFilter(t)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize ${
              actorFilter === t ? "bg-rose-600 text-white" : "border border-slate-700"
            }`}
          >
            {t.replace("_", " ")}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-400 dark:border-slate-800">
              <th className="pb-3">Actor</th>
              <th className="pb-3">Type</th>
              <th className="pb-3">Action</th>
              <th className="pb-3">Resource</th>
              <th className="pb-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filtered.map((a) => (
              <tr key={a.id}>
                <td className="py-3 font-semibold">{a.actor_name}</td>
                <td className="py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      a.actor_type === "ai_agent"
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-indigo-500/15 text-indigo-400"
                    }`}
                  >
                    {a.actor_type}
                  </span>
                </td>
                <td className="py-3 font-mono text-rose-400">{a.action}</td>
                <td className="py-3">
                  {a.resource_type} ({a.resource_id})
                </td>
                <td className="py-3 font-mono text-[11px] text-slate-400">
                  <ShieldCheck className="mr-1 inline h-3 w-3 text-emerald-500" />
                  {JSON.stringify(a.details)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
