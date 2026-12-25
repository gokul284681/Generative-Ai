"use client";

import React from "react";
import { CharacterAvatarRenderer } from "@/character-engine/CharacterAvatarRenderer";
import { AnimationStateId } from "@/character-engine/types";
import { useAppStore } from "@/stores/useAppStore";
import { getFranchiseTheme } from "@/themes/franchiseThemes";

export function ModuleHeader({
  title,
  subtitle,
  franchise,
  characterName,
  state = "idle",
  rightSlot,
}: {
  title: string;
  subtitle: string;
  franchise: string;
  characterName: string;
  state?: AnimationStateId;
  rightSlot?: React.ReactNode;
}) {
  const { reducedMotion } = useAppStore();
  const theme = getFranchiseTheme(franchise);

  return (
    <div
      className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/80 sm:flex-row sm:items-center"
      style={{ borderLeft: `4px solid ${theme.accentHex}` }}
    >
      <div className="flex items-center gap-4">
        <CharacterAvatarRenderer
          characterName={characterName}
          franchise={franchise}
          state={state}
          size="md"
          reducedMotion={reducedMotion}
        />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">{title}</h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${theme.badgeBg} ${theme.badgeText}`}
            >
              {franchise} • {characterName}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        </div>
      </div>
      {rightSlot && <div className="flex flex-wrap items-center gap-2">{rightSlot}</div>}
    </div>
  );
}
