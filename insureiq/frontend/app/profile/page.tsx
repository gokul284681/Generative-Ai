"use client";

import React from "react";
import { HelpCircle, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { CharacterAvatarRenderer } from "@/character-engine/CharacterAvatarRenderer";

export default function ProfilePage() {
  const {
    user,
    theme,
    setTheme,
    reducedMotion,
    setReducedMotion,
    companionsVisible,
    setCompanionsVisible,
  } = useAppStore();

  async function syncPrefs(next: {
    theme?: "light" | "dark";
    reduced_motion?: boolean;
    character_companions?: boolean;
  }) {
    try {
      await apiFetch("/auth/me/preferences", {
        method: "PATCH",
        body: JSON.stringify(next),
      });
    } catch {
      // keep local state if offline
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <ModuleHeader
        title="User Profile, Accessibility & Help Centre"
        subtitle="Minnie Mouse guides profile preferences and accessibility controls while Goofy supports InsureIQ Help Centre."
        franchise="Mickey Mouse and Friends"
        characterName="Minnie Mouse"
        state="welcome"
      />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="text-sm font-bold">Account & Accessibility Controls</h2>
          <div className="mt-3 space-y-2 text-xs text-slate-400">
            <div><strong>Name:</strong> {user?.full_name}</div>
            <div><strong>Email:</strong> {user?.email}</div>
            <div><strong>Role:</strong> {user?.role}</div>
            <div><strong>Department:</strong> {user?.department}</div>
          </div>

          <div className="mt-5 space-y-3 border-t border-slate-800 pt-4 text-xs">
            <label className="flex items-center justify-between">
              <span>Dark Theme</span>
              <input
                type="checkbox"
                checked={theme === "dark"}
                onChange={(e) => {
                  const val = e.target.checked ? "dark" : "light";
                  setTheme(val);
                  syncPrefs({ theme: val });
                }}
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Reduced Motion (Static Character Fallback)</span>
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => {
                  setReducedMotion(e.target.checked);
                  syncPrefs({ reduced_motion: e.target.checked });
                }}
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Show Contextual Character Companions</span>
              <input
                type="checkbox"
                checked={companionsVisible}
                onChange={(e) => {
                  setCompanionsVisible(e.target.checked);
                  syncPrefs({ character_companions: e.target.checked });
                }}
              />
            </label>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex items-center gap-3">
            <CharacterAvatarRenderer characterName="Goofy" franchise="Mickey Mouse and Friends" state="assistance" size="sm" />
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-bold">
                <HelpCircle className="h-4 w-4 text-blue-400" /> Goofy Help Centre
              </h2>
              <p className="text-xs text-slate-400">Quick enterprise guidance</p>
            </div>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-slate-400">
            <li>• Upload ACORD 125/140, SOV, or ZIP archives in <strong>Document Intake</strong>.</li>
            <li>• Click any extracted field in <strong>Document Processing</strong> to highlight its bounding box.</li>
            <li>• Resolve high/critical QC discrepancies in <strong>Exception Management</strong> before quoting.</li>
            <li className="flex items-center gap-1.5 text-emerald-400">
              <ShieldCheck className="h-4 w-4" /> AI insights are advisory; human underwriters approve & bind.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
