"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Flame, Sparkles, X } from "lucide-react";
import { useSagaStore } from "@/stores/useSagaStore";

/**
 * Floating non-blocking Character Arc toast triggered automatically whenever
 * any application action fires setScenario() or triggerCharacterArc().
 */
export function CharacterArcOverlay() {
  const { activeArcTrigger, dismissArcTrigger, streak, experienceMode, gamifyHudEnabled, reducedMotion } =
    useSagaStore();

  useEffect(() => {
    if (!activeArcTrigger) return;
    const timer = setTimeout(() => {
      dismissArcTrigger();
    }, 4200);
    return () => clearTimeout(timer);
  }, [activeArcTrigger, dismissArcTrigger]);

  if (experienceMode === "professional" || !gamifyHudEnabled) return null;

  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 w-[min(92vw,490px)] -translate-x-1/2">
      <AnimatePresence mode="wait">
        {activeArcTrigger && (
          <motion.div
            key={activeArcTrigger.id}
            initial={reducedMotion ? false : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.28 }}
            className="insureiq-glass pointer-events-auto relative overflow-hidden border-sagaGold/65 bg-midnight/92 p-3.5 shadow-[0_16px_48px_rgba(0,0,0,0.75)]"
          >
            <div className="flex items-start gap-3">
              <div className="relative shrink-0">
                <img
                  src={activeArcTrigger.avatar}
                  alt={activeArcTrigger.characterName}
                  className="h-12 w-12 rounded-full border-2 border-sagaGold object-cover shadow-[0_0_18px_rgba(245,183,49,0.5)]"
                />
                <span className="absolute -bottom-1 -right-1 flex h-5 items-center gap-0.5 rounded-full border border-midnight bg-sagaGold px-1.5 text-[10px] font-bold text-midnight">
                  +{activeArcTrigger.xpGained}
                </span>
              </div>

              <div className="min-w-0 flex-1 pr-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                    <Sparkles className="h-3 w-3 text-sagaGold" />
                    {activeArcTrigger.kanda}
                  </span>
                  <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                    <Flame className="h-2.5 w-2.5" /> Streak ×{streak}
                  </span>
                </div>
                <div className="mt-0.5 font-display text-sm font-bold text-sagaWhite">
                  {activeArcTrigger.characterName} · <span className="text-sagaGold">{activeArcTrigger.arcTitle}</span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-iceBlue/90">{activeArcTrigger.actionLabel}</p>
                <p className="mt-1 line-clamp-1 text-[10px] italic text-paleBlue/85">{activeArcTrigger.arc}</p>
              </div>

              <button
                type="button"
                onClick={dismissArcTrigger}
                aria-label="Dismiss character arc notification"
                className="absolute right-2.5 top-2.5 rounded p-1 text-iceBlue/60 hover:bg-royalIndigo/60 hover:text-sagaWhite"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
