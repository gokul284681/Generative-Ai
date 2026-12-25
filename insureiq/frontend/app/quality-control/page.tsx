"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ClipboardCheck, ShieldAlert } from "lucide-react";
import { apiFetch } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { CharacterAvatarRenderer } from "@/character-engine/CharacterAvatarRenderer";

interface QCField {
  id: string;
  document_id: string;
  submission_id: string;
  field_label: string;
  field_value: string;
  confidence: number;
  validation_status: string;
  validation_note: string;
  qc_status: string;
}

export default function QualityControlPage() {
  const qc = useQueryClient();
  const { triggerReaction } = useAppStore();
  const [editId, setEditId] = useState<string | null>(null);
  const [editVal, setEditVal] = useState("");

  const { data: fields } = useQuery({
    queryKey: ["qc-queue"],
    queryFn: () => apiFetch<QCField[]>("/qc/queue"),
  });

  const qcMutation = useMutation({
    mutationFn: ({ id, qc_status, corrected_value }: { id: string; qc_status: string; corrected_value?: string }) =>
      apiFetch(`/qc/fields/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ qc_status, corrected_value }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["qc-queue"] });
      setEditId(null);
      triggerReaction({
        event: "evidence_verified",
        character: "Uncle",
        franchise: "Jackie Chan Adventures",
        state: "success",
        message: "One more thing! Uncle verified the evidence update and recorded the audit trail.",
      });
    },
  });

  const flagged = (fields || []).filter((f) => f.validation_status !== "valid" || f.qc_status === "pending");

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Quality Control & Evidence Investigation"
        subtitle="Jackie Chan investigates anomalies, Jade Chan triages exceptions, Uncle verifies compliance, and Tohru assists human reviewers."
        franchise="Jackie Chan Adventures"
        characterName="Jackie Chan"
        state={flagged.length > 0 ? "searching" : "success"}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4">
          <CharacterAvatarRenderer characterName="Uncle" franchise="Jackie Chan Adventures" state="assistance" size="sm" />
          <div className="text-xs">
            <div className="font-bold">Uncle — Compliance Rule</div>
            <div className="text-slate-400">All TIV variances &gt;5% must be verified against primary PDF evidence.</div>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4">
          <CharacterAvatarRenderer characterName="Tohru" franchise="Jackie Chan Adventures" state="idle" size="sm" />
          <div className="text-xs">
            <div className="font-bold">Tohru — Human Review Assist</div>
            <div className="text-slate-400">{flagged.length} item(s) awaiting QC verification or correction.</div>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4">
          <CharacterAvatarRenderer characterName="Captain Black" franchise="Jackie Chan Adventures" state="idle" size="sm" />
          <div className="text-xs">
            <div className="font-bold">Captain Black — Section 13 Audit</div>
            <div className="text-slate-400">Every field edit records actor identity and timestamp.</div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {(fields || []).map((f) => (
          <div
            key={f.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex items-center gap-2 text-xs">
                {f.validation_status === "valid" ? (
                  <ClipboardCheck className="h-4 w-4 text-emerald-500" />
                ) : (
                  <ShieldAlert className="h-4 w-4 text-rose-500" />
                )}
                <span className="font-bold">{f.field_label}</span>
                <span className="font-mono text-slate-400">({Math.round(f.confidence * 100)}% conf)</span>
              </div>
              {editId === f.id ? (
                <div className="mt-2 flex gap-2">
                  <input
                    value={editVal}
                    onChange={(e) => setEditVal(e.target.value)}
                    className="rounded-lg border border-rose-500 bg-slate-950 px-2.5 py-1 text-xs text-white"
                  />
                  <button
                    onClick={() => qcMutation.mutate({ id: f.id, qc_status: "corrected", corrected_value: editVal })}
                    className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Save Correction
                  </button>
                </div>
              ) : (
                <div className="mt-1 font-mono text-sm font-semibold text-indigo-400">{f.field_value}</div>
              )}
              {f.validation_note && <p className="mt-1 text-xs text-slate-500">{f.validation_note}</p>}
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] capitalize text-slate-300">
                {f.qc_status}
              </span>
              <button
                onClick={() => {
                  setEditId(f.id);
                  setEditVal(f.field_value);
                }}
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                Correct
              </button>
              <button
                onClick={() => qcMutation.mutate({ id: f.id, qc_status: "verified" })}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Verify
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
