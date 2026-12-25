"use client";

import React from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Compass,
  FileSearch,
  HelpCircle,
  Loader2,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { AnimationStateId } from "./types";
import { getFranchiseTheme } from "@/themes/franchiseThemes";
import { CharacterVisualIllustration } from "./CharacterVisualIllustration";

interface AvatarProps {
  characterName: string;
  franchise: string;
  state: AnimationStateId;
  availability?: "pending_asset" | "licensed_ready";
  assetReference?: string;
  size?: "sm" | "md" | "lg" | "xl";
  reducedMotion?: boolean;
  isUltimate?: boolean;
  isAntagonist?: boolean;
}

function StateGlyph({ state }: { state: AnimationStateId }) {
  switch (state) {
    case "thinking":
      return <Sparkles className="h-3 w-3" />;
    case "searching":
      return <FileSearch className="h-3 w-3" />;
    case "processing":
      return <Loader2 className="h-3 w-3 animate-spin" />;
    case "discovering":
      return <Compass className="h-3 w-3" />;
    case "success":
    case "celebration":
      return <CheckCircle2 className="h-3 w-3" />;
    case "warning":
      return <AlertTriangle className="h-3 w-3" />;
    case "error":
      return <ShieldAlert className="h-3 w-3" />;
    case "welcome":
      return <UserCheck className="h-3 w-3" />;
    case "assistance":
      return <HelpCircle className="h-3 w-3" />;
    default:
      return <Bot className="h-3 w-3" />;
  }
}

export function CharacterAvatarRenderer({
  characterName,
  franchise,
  state,
  availability = "pending_asset",
  size = "md",
  reducedMotion = false,
  isUltimate = false,
  isAntagonist = false,
}: AvatarProps) {
  const theme = getFranchiseTheme(franchise);

  const stateBadgeColor =
    state === "error"
      ? "bg-rose-500 text-white"
      : state === "warning"
      ? "bg-amber-500 text-slate-950"
      : state === "success" || state === "celebration"
      ? "bg-emerald-500 text-white"
      : "bg-slate-900 text-slate-100";

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center rounded-2xl p-0.5"
      style={{
        background: `radial-gradient(circle at 30% 25%, ${theme.accentHex}26, rgba(15,23,42,0.5))`,
      }}
      title={`${characterName} (${franchise}) — ${
        availability === "pending_asset"
          ? "Stylized Animated Rig • Official Studio Asset Pending License"
          : "Licensed Studio Asset Ready"
      }`}
    >
      <CharacterVisualIllustration
        characterName={characterName}
        franchise={franchise}
        state={state}
        size={size}
        reducedMotion={reducedMotion}
        isUltimate={isUltimate}
        isAntagonist={isAntagonist}
      />

      {/* State Indicator Pill */}
      <span
        className={`absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-slate-950 shadow ${stateBadgeColor}`}
        title={`Animation state: ${state}`}
      >
        <StateGlyph state={state} />
      </span>
    </div>
  );
}
