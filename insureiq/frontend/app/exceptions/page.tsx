"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertOctagon, CheckCircle2, PlusCircle } from "lucide-react";
import { apiFetch } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";
import { ModuleHeader } from "@/components/layout/ModuleHeader";

interface ExceptionRow {
  id: string;
  submission_id: string;
  title: string;
  severity: string;
  category: string;
  description: string;
  status: string;
  assigned_to: string;
  resolution_notes: string;
}

export default function ExceptionsPage() {
  const qc = useQueryClient();
  const { triggerReaction } = useAppStore();
  const [statusFilter, setStatusFilter] = useState("all");
  const [resolveNotes, setResolveNotes] = useState<Record<string, string>>({});
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const { data: exceptions } = useQuery({
    queryKey: ["exceptions", statusFilter],
    queryFn: () =>
      apiFetch<ExceptionRow[]>(
        `/qc/exceptions${statusFilter !== "all" ? `?status=${statusFilter}` : ""}`
      ),
  });

  const resolveMut = useMutation({
    mutationFn: ({ id, status, notes }: { id: string; status: string; notes: string }) =>
      apiFetch(`/qc/exceptions/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, resolution_notes: notes }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["exceptions"] });
      triggerReaction({
        event: "evidence_verified",
        character: "Jade Chan",
        franchise: "Jackie Chan Adventures",
        state: "success",
        message: "Jade & Jackie updated the exception investigation status.",
      });
    },
  });

  const createMut = useMutation({
    mutationFn: () =>
      apiFetch("/qc/exceptions", {
        method: "POST",
        body: JSON.stringify({
          submission_id: "sub_001",
          title: newTitle,
          severity: "medium",
          description: newDesc,
        }),
      }),
    onSuccess: () => {
      setNewTitle("");
      setNewDesc("");
      qc.invalidateQueries({ queryKey: ["exceptions"] });
    },
  });

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Exception Management"
        subtitle="Jade Chan tracks cross-document discrepancies, missing NFPA inspections, and duplicate flags until human resolution."
        franchise="Jackie Chan Adventures"
        characterName="Jade Chan"
        state="warning"
      />

      <div className="flex flex-wrap gap-2">
        {["all", "open", "investigating", "resolved"].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize ${
              statusFilter === s
                ? "bg-rose-600 text-white"
                : "border border-slate-300 dark:border-slate-700"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Create Exception Box */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70">
        <div className="mb-2 flex items-center gap-2 text-xs font-bold">
          <PlusCircle className="h-4 w-4 text-rose-500" /> Log New QC Exception
        </div>
        <div className="grid gap-2 md:grid-cols-3">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Exception title..."
            className="rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
          />
          <input
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Detailed evidence discrepancy description..."
            className="rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-700"
          />
          <button
            disabled={!newTitle || !newDesc}
            onClick={() => createMut.mutate()}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
          >
            Create Exception
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {(exceptions || []).map((e) => (
          <div
            key={e.id}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertOctagon
                  className={`h-4 w-4 ${
                    e.severity === "critical" || e.severity === "high"
                      ? "text-rose-500"
                      : "text-amber-500"
                  }`}
                />
                <span className="font-bold">{e.title}</span>
                <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase text-rose-400">
                  {e.severity}
                </span>
              </div>
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] capitalize text-slate-300">
                {e.status}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-300">{e.description}</p>
            <div className="mt-2 text-[11px] text-slate-400">
              Submission: {e.submission_id} • Assigned: {e.assigned_to}
            </div>

            {e.status !== "resolved" ? (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-800 pt-3">
                <input
                  value={resolveNotes[e.id] || ""}
                  onChange={(ev) =>
                    setResolveNotes((prev) => ({ ...prev, [e.id]: ev.target.value }))
                  }
                  placeholder="Enter verified resolution rationale..."
                  className="min-w-[240px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
                <button
                  onClick={() =>
                    resolveMut.mutate({
                      id: e.id,
                      status: "resolved",
                      notes: resolveNotes[e.id] || "Verified and reconciled against broker confirmation.",
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark Resolved
                </button>
              </div>
            ) : (
              <div className="mt-3 rounded-xl bg-emerald-500/10 p-2.5 text-xs text-emerald-400">
                Resolved: {e.resolution_notes}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
