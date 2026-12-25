"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Flame, Landmark, MapPin, Phone, Sparkles, X } from "lucide-react";
import type { ActiveOverlay } from "@/types/restroverse";

interface DiscoverModalProps {
  overlay: ActiveOverlay;
  onClose: () => void;
  onSwitchTab: (tab: ActiveOverlay) => void;
  onEnterAsGuest: () => void;
}

export function DiscoverModal({
  overlay,
  onClose,
  onSwitchTab,
  onEnterAsGuest,
}: DiscoverModalProps) {
  const isOpen = overlay !== "none";

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="discover-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 px-4 py-8 backdrop-blur-md"
        >
          <motion.div
            key="discover-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="discover-modal-title"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#f6d58e]/30 bg-[#140c09]/95 p-6 text-[#faf3e8] shadow-[0_24px_90px_rgba(0,0,0,0.8)] sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#e6d6be] transition-colors hover:border-[#f6d58e]/60 hover:text-[#f6d58e]"
            >
              <X className="h-4 w-4" />
            </button>

            <div role="tablist" aria-label="Chettinad Heritage Information" className="mb-6 flex flex-wrap gap-2 border-b border-white/10 pb-4 pr-10">
              {[
                { id: "discover" as const, label: "Our Heritage" },
                { id: "story" as const, label: "Our Story" },
                { id: "contact" as const, label: "Contact & Hours" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={overlay === t.id}
                  onClick={() => onSwitchTab(t.id)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold tracking-wider uppercase transition-all ${
                    overlay === t.id
                      ? "bg-[#f6d58e] text-[#170c06]"
                      : "text-[#cbb694] hover:bg-white/5 hover:text-[#f6d58e]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {overlay === "contact" ? (
              <div className="space-y-5">
                <div>
                  <h3 id="discover-modal-title" className="font-display text-2xl font-semibold text-[#f6d58e] sm:text-3xl">
                    Visit The Chettinad Mansion
                  </h3>
                  <p className="mt-1 text-sm text-[#d9c7ae]">
                    Cross our Athangudi verandah freely — no account or booking barrier required.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="flex items-center gap-2 text-[#f6d58e]">
                      <MapPin className="h-4 w-4" />
                      <span className="text-xs font-semibold tracking-wider uppercase">Location</span>
                    </div>
                    <p className="mt-2 text-sm text-[#f7eee2]">
                      742 Athangudi Heritage Promenade<br />
                      Karaikudi Courtyard Quarter
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="flex items-center gap-2 text-[#f6d58e]">
                      <Clock className="h-4 w-4" />
                      <span className="text-xs font-semibold tracking-wider uppercase">Opening Hours</span>
                    </div>
                    <p className="mt-2 text-sm text-[#f7eee2]">
                      Monday – Sunday<br />
                      11:30 AM – 11:30 PM
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center gap-2 text-[#f6d58e]">
                    <Phone className="h-4 w-4" />
                    <span className="text-xs font-semibold tracking-wider uppercase">Concierge &amp; Inquiries</span>
                  </div>
                  <p className="mt-2 text-sm text-[#f7eee2]">
                    concierge@restroverse.example &nbsp;•&nbsp; +1 (555) 234-8910
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold tracking-[0.2em] text-[#d99b38] uppercase">
                    {overlay === "story" ? "Karaikudi Craftsmanship" : "Chettinad Heritage"}
                  </p>
                  <h3 id="discover-modal-title" className="mt-1 font-display text-2xl font-semibold text-[#fff6e8] sm:text-3xl">
                    The Heritage of Chettinad. The Magic of Every Meal.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#e6d5be]/90">
                    Inspired by the palatial ancestral mansions of Karaikudi, RESTROVERSE celebrates
                    handcrafted Athangudi geometric tiles, carved Burma teakwood pillars, sunlit open
                    Mutram courtyards, and warm Tamil hospitality guided by Chef Bruno.
                  </p>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#f6d58e]/20 bg-white/5 p-4">
                    <Sparkles className="h-5 w-5 text-[#f6d58e]" />
                    <h4 className="mt-2 font-display text-lg font-medium text-[#fff4e3]">
                      Athangudi Tiles
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-[#cbb694]">
                      Handmade earthy floral &amp; geometric oxide tiles glowing beneath brass lamps.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#f6d58e]/20 bg-white/5 p-4">
                    <Landmark className="h-5 w-5 text-[#f6d58e]" />
                    <h4 className="mt-2 font-display text-lg font-medium text-[#fff4e3]">
                      Burma Teak &amp; Mutram
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-[#cbb694]">
                      Turned teak pillars and carved doors opening onto an open-sky courtyard.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#f6d58e]/20 bg-white/5 p-4">
                    <Flame className="h-5 w-5 text-[#f6d58e]" />
                    <h4 className="mt-2 font-display text-lg font-medium text-[#fff4e3]">
                      Timeless Flavours
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-[#cbb694]">
                      Freshly ground spices, brass vessels, and traditional banana-leaf warmth.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-7 flex justify-end gap-3 border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-white/15 px-5 py-2.5 text-xs font-medium tracking-wider text-[#e6d6be] uppercase hover:border-white/30"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEnterAsGuest();
                }}
                className="rounded-full bg-gradient-to-r from-[#d99b38] to-[#f6d58e] px-6 py-2.5 text-xs font-bold tracking-wider text-[#170c06] uppercase shadow-[0_6px_24px_rgba(217,155,56,0.35)]"
              >
                Explore As Guest
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
