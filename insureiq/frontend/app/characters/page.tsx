"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Search, ShieldAlert, Sparkles } from "lucide-react";
import { API_BASE, apiFetch } from "@/services/api";
import { AnimationStateId, CharacterRecord, TalismanRecord } from "@/character-engine/types";
import { CharacterAvatarRenderer } from "@/character-engine/CharacterAvatarRenderer";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { getFranchiseTheme } from "@/themes/franchiseThemes";

const PREVIEW_STATES: AnimationStateId[] = [
  "idle",
  "welcome",
  "thinking",
  "searching",
  "processing",
  "discovering",
  "success",
  "warning",
  "error",
  "celebration",
  "inactive",
];

const FRANCHISES = [
  "all",
  "Tom & Jerry",
  "Ben 10",
  "Jackie Chan Adventures",
  "Marvel",
  "Mickey Mouse and Friends",
  "Pink Panther",
  "Pokémon",
  "Aladdin",
  "Sinbad: Legend of the Seven Seas",
];

export default function CharacterGalleryPage() {
  const [franchise, setFranchise] = useState("all");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [tab, setTab] = useState<"characters" | "talismans">("characters");
  const [selectedChar, setSelectedChar] = useState<CharacterRecord | null>(null);
  const [previewState, setPreviewState] = useState<AnimationStateId>("idle");

  const { data: charsRes } = useQuery({
    queryKey: ["characters", franchise, search, categoryFilter],
    queryFn: () =>
      apiFetch<{ total: number; items: CharacterRecord[] }>(
        `/characters?franchise=${encodeURIComponent(franchise)}&q=${encodeURIComponent(search)}&category=${encodeURIComponent(categoryFilter)}`
      ),
  });

  const { data: talismans } = useQuery({
    queryKey: ["talismans"],
    queryFn: () => apiFetch<TalismanRecord[]>("/characters/talismans"),
  });

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Unified Character Registry & Gallery"
        subtitle="331 researched character records across 9 franchises + 12 Jackie Chan Adventures Zodiac Talismans. Transparent asset licensing status."
        franchise="Ben 10"
        characterName="Ben Tennyson"
        state="discovering"
        rightSlot={
          <div className="flex flex-wrap gap-2">
            <a
              href={`${API_BASE}/characters/export/character_inventory.csv`}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </a>
            <a
              href={`${API_BASE}/characters/export/character_inventory.json`}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" /> JSON
            </a>
            <a
              href={`${API_BASE}/characters/export/character_completeness_report.md`}
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Download className="h-3.5 w-3.5" /> Completeness Report
            </a>
          </div>
        }
      />

      <div className="flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-300">
        <ShieldAlert className="h-4 w-4 shrink-0" />
        <span>
          <strong>Licensing & Asset Integrity:</strong> All 331 characters have full registry metadata,
          animation state machines, and drop-in asset paths configured. Commercial franchise artwork is marked{" "}
          <code className="rounded bg-slate-950 px-1.5 py-0.5">requires_authorized_asset / pending_asset</code> until licensed files are supplied.
        </span>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <button
            onClick={() => setTab("characters")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === "characters" ? "bg-indigo-600 text-white" : "border border-slate-700"
            }`}
          >
            Character Inventory ({charsRes?.total || 0})
          </button>
          <button
            onClick={() => setTab("talismans")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === "talismans" ? "bg-rose-600 text-white" : "border border-slate-700"
            }`}
          >
            12 Chinese Zodiac Talismans (Artifacts)
          </button>
        </div>

        {tab === "characters" && (
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, series, species..."
                className="rounded-xl border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-white"
              />
            </div>
            <select
              value={franchise}
              onChange={(e) => setFranchise(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            >
              {FRANCHISES.map((f) => (
                <option key={f} value={f}>
                  {f === "all" ? "All 9 Franchises" : f}
                </option>
              ))}
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            >
              <option value="all">All Categories</option>
              <option value="Alien Transformation">Omnitrix Base Aliens</option>
              <option value="Ultimate Alien Form">Ben 10 Ultimate Forms</option>
              <option value="Antagonist">Antagonists</option>
              <option value="Main">Main Characters</option>
            </select>
          </div>
        )}
      </div>

      {tab === "talismans" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(talismans || []).map((t) => (
            <div
              key={t.talisman_id}
              className="rounded-2xl border border-rose-500/30 bg-white p-4 text-xs shadow-sm dark:bg-slate-900/70"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-rose-400">{t.name}</span>
                <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-400">
                  {t.classification}
                </span>
              </div>
              <div className="mt-1 font-semibold">Power: {t.power}</div>
              <p className="mt-1 text-slate-400">{t.description}</p>
              <div className="mt-2 text-[11px] text-slate-500">
                Holders: {t.associated_characters}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {(charsRes?.items || []).map((c) => {
            const theme = getFranchiseTheme(c.franchise);
            return (
              <button
                key={c.character_id}
                onClick={() => {
                  setSelectedChar(c);
                  setPreviewState("welcome");
                }}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left text-xs shadow-sm transition hover:border-indigo-500 dark:border-slate-800 dark:bg-slate-900/70"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <CharacterAvatarRenderer
                      characterName={c.character_name}
                      franchise={c.franchise}
                      state={c.is_main_character ? "idle" : "assistance"}
                      size="md"
                      isUltimate={c.base_or_ultimate === "Ultimate"}
                      isAntagonist={c.is_antagonist}
                    />
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${theme.badgeBg} ${theme.badgeText}`}>
                      {c.franchise}
                    </span>
                  </div>
                  <div className="mt-3 text-sm font-bold">{c.character_name}</div>
                  <div className="text-[11px] text-slate-400">
                    {c.series} • {c.category}
                  </div>
                  {c.base_or_ultimate === "Ultimate" && (
                    <span className="mt-1 inline-block rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-bold text-purple-300">
                      Ultimate Form (Base: {c.base_character})
                    </span>
                  )}
                  <p className="mt-2 line-clamp-2 text-slate-500 dark:text-slate-400">
                    {c.description}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-2 text-[10px] text-amber-400">
                  <span>{c.character_id}</span>
                  <span>Asset Pending</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Character Details Drawer / Modal */}
      {selectedChar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setSelectedChar(null)}>
          <div
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-700 bg-slate-900 p-6 text-xs text-slate-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-4">
              <CharacterAvatarRenderer
                characterName={selectedChar.character_name}
                franchise={selectedChar.franchise}
                state={previewState}
                size="xl"
                isUltimate={selectedChar.base_or_ultimate === "Ultimate"}
                isAntagonist={selectedChar.is_antagonist}
              />
              <div>
                <h3 className="text-lg font-bold">{selectedChar.character_name}</h3>
                <div className="text-slate-400">
                  {selectedChar.franchise} • {selectedChar.series}
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-indigo-300">{selectedChar.category}</span>
                  <span className="rounded bg-amber-500/20 px-2 py-0.5 text-amber-300">{selectedChar.licence_status}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Interactive Animation State Preview ({previewState})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PREVIEW_STATES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setPreviewState(st)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-medium capitalize ${
                      previewState === st
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-800 pt-4">
              <p><strong>Description:</strong> {selectedChar.description}</p>
              <p><strong>Relationships:</strong> {selectedChar.relationships}</p>
              <p><strong>Appearance Era:</strong> {selectedChar.season_or_film_appearance}</p>
              {selectedChar.species && <p><strong>Species:</strong> {selectedChar.species}</p>}
              {selectedChar.suggested_agent_representation && (
                <p><strong>Suggested AI Agent:</strong> {selectedChar.suggested_agent_representation}</p>
              )}
              <p><strong>Asset Drop-In Path:</strong> <code>{selectedChar.asset_reference}</code></p>
              <p><strong>Animation Profile:</strong> <code>{selectedChar.animation_profile}</code></p>
              <p><strong>Sources:</strong> {selectedChar.source_references.join(" • ")}</p>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setSelectedChar(null)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white"
              >
                <Sparkles className="h-3.5 w-3.5" /> Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
