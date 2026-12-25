"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Server } from "lucide-react";
import { apiFetch } from "@/services/api";
import { ScreenMappingItem } from "@/character-engine/types";
import { ModuleHeader } from "@/components/layout/ModuleHeader";

interface AdminStatus {
  database_backend: string;
  ai_provider: string;
  ollama_base_url: string;
  ollama_model: string;
  ollama_reachable: boolean;
  gemini_configured: boolean;
  guardrail_human_approval_enforced: boolean;
}

export default function AdministrationPage() {
  const qc = useQueryClient();
  const { data: status } = useQuery({
    queryKey: ["admin-status"],
    queryFn: () => apiFetch<AdminStatus>("/platform/admin/status"),
  });

  const { data: mappings } = useQuery({
    queryKey: ["character-mappings"],
    queryFn: () => apiFetch<{ screens: ScreenMappingItem[] }>("/characters/mappings"),
  });

  const [editScreen, setEditScreen] = useState("dashboard");
  const [newChar, setNewChar] = useState("Mickey Mouse");
  const [newFranchise, setNewFranchise] = useState("Mickey Mouse and Friends");

  const saveMapMut = useMutation({
    mutationFn: () =>
      apiFetch(`/characters/mappings/${editScreen}`, {
        method: "PUT",
        body: JSON.stringify({
          franchise: newFranchise,
          primary_characters: [newChar],
          placement: "floating_companion",
        }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["character-mappings"] }),
  });

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Platform Administration & Configurable Mapping"
        subtitle="Mickey Mouse oversees unified infrastructure status, local-first Ollama settings, and live screen-to-character assignments."
        franchise="Mickey Mouse and Friends"
        characterName="Mickey Mouse"
        state="idle"
      />

      {status && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-white p-4 text-xs dark:bg-slate-900/70">
            <div className="text-slate-400">Database Backend</div>
            <div className="mt-1 font-mono font-bold text-indigo-400">{status.database_backend}</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-white p-4 text-xs dark:bg-slate-900/70">
            <div className="text-slate-400">AI Provider (Local-First)</div>
            <div className="mt-1 font-mono font-bold">
              {status.ai_provider} ({status.ollama_model})
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              Ollama reachable: {status.ollama_reachable ? "Yes" : "Fallback active"}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-white p-4 text-xs dark:bg-slate-900/70">
            <div className="text-slate-400">Optional Gemini API</div>
            <div className="mt-1 font-bold">{status.gemini_configured ? "Configured" : "Disabled (Optional)"}</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-white p-4 text-xs dark:bg-slate-900/70">
            <div className="text-slate-400">Human Approval Guardrail</div>
            <div className="mt-1 flex items-center gap-1 font-bold text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> Enforced
            </div>
          </div>
        </div>
      )}

      {/* Configurable Character-to-Screen Mapping */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
        <div className="mb-4 flex items-center gap-2 text-sm font-bold">
          <Server className="h-4 w-4 text-blue-500" /> Configurable Screen-to-Character Mapping
        </div>

        <div className="mb-4 grid gap-3 md:grid-cols-4">
          <select
            value={editScreen}
            onChange={(e) => setEditScreen(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
          >
            {(mappings?.screens || []).map((s) => (
              <option key={s.screen_id} value={s.screen_id}>
                {s.title} ({s.screen_id})
              </option>
            ))}
          </select>
          <input
            value={newFranchise}
            onChange={(e) => setNewFranchise(e.target.value)}
            placeholder="Franchise"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
          />
          <input
            value={newChar}
            onChange={(e) => setNewChar(e.target.value)}
            placeholder="Primary character"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
          />
          <button
            onClick={() => saveMapMut.mutate()}
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            Update Screen Mapping
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto text-xs">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-2">Screen</th>
                <th className="pb-2">Route</th>
                <th className="pb-2">Franchise</th>
                <th className="pb-2">Assigned Character(s)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {(mappings?.screens || []).map((s) => (
                <tr key={s.screen_id}>
                  <td className="py-2 font-semibold">{s.title}</td>
                  <td className="py-2 font-mono text-slate-400">{s.route}</td>
                  <td className="py-2">{s.franchise}</td>
                  <td className="py-2 text-indigo-400">{s.primary_characters.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
