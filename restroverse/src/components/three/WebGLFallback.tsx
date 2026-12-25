"use client";

import React from "react";

export function WebGLFallback({ reason }: { reason?: string }) {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-gradient-to-b from-[#0b0816] via-[#1b1116] to-[#26140e]">
      {/* Architectural Warm Glow Fallback for non-WebGL devices */}
      <div className="absolute inset-0 flex items-center justify-center opacity-80">
        <div className="relative flex h-[540px] w-[780px] max-w-[92vw] flex-col items-center justify-end rounded-t-[180px] border-2 border-[#d4922a]/40 bg-gradient-to-b from-[#2f1a12]/90 via-[#1f100b]/95 to-[#120906] p-8 shadow-[0_0_120px_rgba(246,213,142,0.22)]">
          <div className="mb-auto mt-6 rounded-lg border border-[#f6d58e]/50 bg-[#1a0f0a] px-8 py-4 text-center shadow-[0_0_40px_rgba(246,213,142,0.25)]">
            <p className="font-crest text-2xl tracking-[0.25em] text-[#f6d58e] sm:text-3xl">
              RESTROVERSE
            </p>
            <p className="mt-1 text-xs tracking-[0.2em] text-[#d9b677]">
              THE GRAND BISTRO
            </p>
          </div>
          <div className="grid w-full max-w-md grid-cols-2 gap-4 pb-6">
            <div className="h-56 rounded-t-lg border-2 border-[#c6821e]/50 bg-gradient-to-b from-[#ffd480]/25 to-[#8a4d1a]/15" />
            <div className="h-56 rounded-t-lg border-2 border-[#c6821e]/50 bg-gradient-to-b from-[#ffd480]/25 to-[#8a4d1a]/15" />
          </div>
        </div>
      </div>
      {reason && (
        <div className="sr-only" aria-live="polite">
          {reason}
        </div>
      )}
    </div>
  );
}
