"use client";

import React from "react";
import { motion } from "framer-motion";
import { RotateCcw } from "lucide-react";

interface GuestWelcomeOverlayProps {
  onReplayEntrance: () => void;
  onOpenDiscover: () => void;
}

export function GuestWelcomeOverlay({
  onReplayEntrance,
  onOpenDiscover,
}: GuestWelcomeOverlayProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-end px-4 pb-16 pt-20 sm:items-start sm:justify-end sm:px-10 sm:pb-16"
    >
      <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-white/15 bg-[#18100c]/82 p-5 text-left shadow-2xl backdrop-blur-md sm:p-7">
        <p className="text-[11px] font-semibold tracking-[0.2em] text-[#d8b162] uppercase">
          Guest Access Active
        </p>

        <h2 className="mt-2 font-display text-2xl font-semibold leading-tight tracking-tight text-[#faf5ec] sm:text-4xl">
          Welcome to the{" "}
          <span className="text-[#e8c67e]">Mutram Courtyard</span>
        </h2>

        <p className="mt-2.5 text-xs leading-relaxed text-[#ece2d2]/90 sm:text-sm">
          You have stepped through our Burma teak doors into the open-sky courtyard,
          surrounded by handmade Athangudi tiles and morning light.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onReplayEntrance}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#d8b162] px-5 py-2 text-xs font-semibold tracking-[0.12em] text-[#1a1008] uppercase transition-colors hover:bg-[#e5c278]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Replay Entrance</span>
          </button>

          <button
            type="button"
            onClick={onOpenDiscover}
            className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full border border-[#faf5ec]/35 bg-white/5 px-5 py-2 text-xs font-medium tracking-[0.12em] text-[#faf5ec] uppercase transition-colors hover:border-[#e2be76] hover:text-[#e2be76]"
          >
            Our Heritage
          </button>
        </div>
      </div>
    </motion.div>
  );
}
