"use client";

import React from "react";
import { ShoppingBag, Volume2, VolumeX } from "lucide-react";
import type { ActiveOverlay, AppPhase, LanguageCode } from "@/types/restroverse";

interface HeaderNavProps {
  appPhase: AppPhase;
  activeOverlay: ActiveOverlay;
  soundEnabled: boolean;
  language: LanguageCode;
  cartCount: number;
  onSelectHome: () => void;
  onNavigatePhase: (phase: AppPhase) => void;
  onOpenOverlay: (overlay: ActiveOverlay) => void;
  onToggleSound: () => void;
  onToggleLanguage: () => void;
  onOpenCart: () => void;
}

export function HeaderNav({
  appPhase,
  activeOverlay,
  soundEnabled,
  language,
  cartCount,
  onSelectHome,
  onNavigatePhase,
  onOpenOverlay,
  onToggleSound,
  onToggleLanguage,
  onOpenCart,
}: HeaderNavProps) {
  const isInside = appPhase !== "entry";

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-1.5 px-2.5 py-2.5 sm:gap-2 sm:px-8 sm:py-5">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 bg-gradient-to-b from-[#140d09]/85 via-[#140d09]/40 to-transparent" />

      {/* Left: RESTROVERSE Brand Logo */}
      <button
        type="button"
        onClick={onSelectHome}
        className="pointer-events-auto group flex min-w-0 shrink-0 items-center gap-1.5 rounded-full border border-[#d8b162]/35 bg-[#160e0a]/80 px-2 py-1 backdrop-blur-md transition-all hover:border-[#d8b162]/70 sm:gap-2.5 sm:px-4 sm:py-2"
        aria-label="RESTROVERSE Home"
      >
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#e5c278] to-[#a9792b] font-crest text-[10px] font-bold text-[#140b06] sm:h-7 sm:w-7 sm:text-sm">
          R
        </span>
        <span className="font-crest text-[11px] font-semibold tracking-[0.1em] text-[#e8c67e] sm:text-base sm:tracking-[0.22em]">
          RESTROVERSE
        </span>
      </button>

      {/* Right: Unified Navigation, Language, Cart & Sound */}
      <nav
        aria-label="Primary Navigation"
        className="pointer-events-auto flex max-w-[calc(100vw-145px)] shrink-0 items-center gap-0.5 rounded-full border border-white/15 bg-[#160e0a]/80 px-1.5 py-1 backdrop-blur-md sm:max-w-none sm:gap-4 sm:px-4 sm:py-1.5"
      >
        {isInside ? (
          <>
            <button
              type="button"
              onClick={() => onNavigatePhase("mansion")}
              className={`whitespace-nowrap px-1.5 py-1 text-[11px] font-medium sm:px-2 sm:text-sm ${
                appPhase === "mansion" ? "text-[#e8c67e] underline underline-offset-4" : "text-[#faf5ec]/85 hover:text-[#e8c67e]"
              }`}
            >
              Mansion
            </button>
            <button
              type="button"
              onClick={() => onNavigatePhase("dine-in")}
              className={`hidden whitespace-nowrap px-2 py-1 text-xs font-medium sm:inline-flex sm:text-sm ${
                appPhase === "dine-in" ? "text-[#e8c67e] underline underline-offset-4" : "text-[#faf5ec]/85 hover:text-[#e8c67e]"
              }`}
            >
              Tables
            </button>
            <button
              type="button"
              onClick={() => onNavigatePhase("menu")}
              className={`whitespace-nowrap px-1.5 py-1 text-[11px] font-medium sm:px-2 sm:text-sm ${
                appPhase === "menu" ? "text-[#e8c67e] underline underline-offset-4" : "text-[#faf5ec]/85 hover:text-[#e8c67e]"
              }`}
            >
              Menu
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onSelectHome}
              className={`hidden whitespace-nowrap px-2 py-1 text-sm font-medium sm:inline-flex ${
                activeOverlay === "none" ? "text-[#e8c67e] underline underline-offset-4" : "text-[#faf5ec]/85 hover:text-[#e8c67e]"
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay("story")}
              className={`whitespace-nowrap px-1.5 py-1 text-[11px] font-medium sm:px-2 sm:text-sm ${
                activeOverlay === "story" ? "text-[#e8c67e] underline underline-offset-4" : "text-[#faf5ec]/85 hover:text-[#e8c67e]"
              }`}
            >
              <span className="sm:hidden">Story</span>
              <span className="hidden sm:inline">Our Story</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay("contact")}
              className={`whitespace-nowrap px-1.5 py-1 text-[11px] font-medium sm:px-2 sm:text-sm ${
                activeOverlay === "contact" ? "text-[#e8c67e] underline underline-offset-4" : "text-[#faf5ec]/85 hover:text-[#e8c67e]"
              }`}
            >
              Contact
            </button>
          </>
        )}

        <div className="h-3.5 w-px bg-white/15 sm:h-4" />

        {/* Optional Tamil / English Language Toggle */}
        <button
          type="button"
          onClick={onToggleLanguage}
          aria-label="Toggle English or Tamil"
          className="rounded-full border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-[#e8c67e] transition-colors hover:border-[#d8b162]/55 sm:px-2.5 sm:py-1 sm:text-xs"
        >
          {language === "en" ? "தமிழ்" : "EN"}
        </button>

        {/* Persistent Cart Button when inside restaurant */}
        {isInside && (
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open cart (${cartCount} items)`}
            className="relative flex shrink-0 items-center gap-1 rounded-full border border-[#d8b162]/45 bg-[#d8b162]/15 px-2 py-0.5 text-[11px] font-semibold text-[#e8c67e] transition-colors hover:bg-[#d8b162]/25 sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs"
          >
            <ShoppingBag className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>{cartCount}</span>
          </button>
        )}

        {/* Sound Toggle */}
        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? "Mute ambient sound" : "Enable ambient sound"}
          className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[11px] font-medium transition-all sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs ${
            soundEnabled
              ? "border-[#d8b162]/65 bg-[#d8b162]/15 text-[#e8c67e]"
              : "border-white/15 bg-white/5 text-[#e6d6be] hover:border-[#d8b162]/45 hover:text-[#e8c67e]"
          }`}
        >
          {soundEnabled ? <Volume2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> : <VolumeX className="h-3 w-3 sm:h-3.5 sm:w-3.5" />}
          <span className="hidden sm:inline">{soundEnabled ? "Sound On" : "Sound"}</span>
        </button>
      </nav>
    </header>
  );
}
