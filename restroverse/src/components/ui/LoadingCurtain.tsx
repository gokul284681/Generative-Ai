"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useProgress } from "@react-three/drei";

interface LoadingCurtainProps {
  isReady: boolean;
}

export function LoadingCurtain({ isReady }: LoadingCurtainProps) {
  const { progress } = useProgress();
  const pct = Math.min(100, Math.max(8, Math.round(progress)));

  return (
    <AnimatePresence>
      {!isReady && (
        <motion.div
          key="restroverse-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0b0706] px-6 text-center"
        >
          <div className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-[#f6d58e]/40 bg-[#1a100c] shadow-[0_0_50px_rgba(246,213,142,0.2)]">
            <span className="font-crest text-2xl font-bold tracking-widest text-[#f6d58e]">R</span>
            <div className="absolute inset-0 animate-spin rounded-full border-t-2 border-[#f6d58e]/70 [animation-duration:2.2s]" />
          </div>

          <p className="font-crest text-xl tracking-[0.28em] text-[#f6d58e] sm:text-2xl">
            RESTROVERSE
          </p>
          <p className="mt-2 text-xs tracking-[0.22em] text-[#cbb694] uppercase">
            Preparing The Grand Entrance
          </p>

          <div className="mt-6 h-1 w-56 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#c6821e] via-[#f6d58e] to-[#e5a93c]"
              initial={{ width: "8%" }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.25 }}
            />
          </div>
          <p className="mt-2 text-[11px] tabular-nums text-[#a89274]">{pct}%</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
