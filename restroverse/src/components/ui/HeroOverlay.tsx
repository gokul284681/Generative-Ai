"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { COPY } from "@/lib/i18n";
import type { LanguageCode, ScenePhase } from "@/types/restroverse";

interface HeroOverlayProps {
  scenePhase: ScenePhase;
  language: LanguageCode;
  isCtaHovered: boolean;
  chefDialogue: string;
  reducedMotion: boolean;
  onHoverCta: (hovered: boolean) => void;
  onExploreAsGuest: () => void;
  onDiscoverHeritage: () => void;
}

export function HeroOverlay({
  scenePhase,
  language,
  isCtaHovered,
  chefDialogue,
  reducedMotion,
  onHoverCta,
  onExploreAsGuest,
  onDiscoverHeritage,
}: HeroOverlayProps) {
  const t = COPY[language];
  const showMainHero =
    scenePhase === "establishing" ||
    scenePhase === "tileReveal" ||
    scenePhase === "chefIntro" ||
    scenePhase === "interactive";

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-end px-4 pt-16 pb-14 sm:justify-center sm:px-10 sm:pt-20 sm:pb-16">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[44vh] bg-gradient-to-t from-[#140d09]/88 via-[#140d09]/48 to-transparent sm:inset-y-0 sm:right-auto sm:h-auto sm:w-[46vw] sm:bg-gradient-to-r sm:from-[#140d09]/82 sm:via-[#140d09]/38 sm:to-transparent" />

      <div className="relative flex w-full items-end justify-between sm:items-center">
        <AnimatePresence>
          {showMainHero && (
            <motion.section
              key="hero-block"
              aria-label="Restroverse Chettinad Heritage Guest Entrance"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#18100c]/78 p-4 backdrop-blur-md sm:border-none sm:bg-transparent sm:p-0 sm:backdrop-blur-none"
            >
              <p className="font-crest text-[11px] font-semibold tracking-[0.26em] text-[#e2be76] uppercase sm:text-xs">
                {t.vanakkam}
              </p>

              <h1 className="mt-1.5 font-display text-[30px] font-semibold leading-[1.06] tracking-tight text-[#faf5ec] drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)] sm:text-5xl lg:text-[56px]">
                {t.heroHeadlineLead}{" "}
                <span className="text-[#e8c67e]">{t.heroHeadlineAccent}</span>
              </h1>

              <p className="mt-2.5 max-w-md text-xs leading-relaxed text-[#f2eadc]/92 sm:mt-4 sm:text-base">
                {t.heroSub}
              </p>

              <p className="mt-2 text-[11px] text-[#e2be76] sm:hidden">
                Chef Bruno: &ldquo;{chefDialogue}&rdquo;
              </p>

              <div className="pointer-events-auto mt-4 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:items-center sm:gap-3.5">
                <motion.button
                  type="button"
                  onClick={onExploreAsGuest}
                  onMouseEnter={() => onHoverCta(true)}
                  onMouseLeave={() => onHoverCta(false)}
                  onFocus={() => onHoverCta(true)}
                  onBlur={() => onHoverCta(false)}
                  whileHover={reducedMotion ? undefined : { y: -2, scale: 1.015 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.985 }}
                  className={`group inline-flex min-h-[46px] items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-[#d8b162] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#1a1008] transition-all duration-300 hover:bg-[#e5c278] sm:min-h-[50px] sm:px-7 sm:text-sm ${
                    isCtaHovered
                      ? "shadow-[0_8px_28px_rgba(216,177,98,0.45)]"
                      : "shadow-[0_6px_20px_rgba(0,0,0,0.32)]"
                  }`}
                >
                  <span>{t.exploreGuest}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
                </motion.button>

                <button
                  type="button"
                  onClick={onDiscoverHeritage}
                  className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full border border-[#faf5ec]/40 bg-[#18100c]/55 px-5 py-2.5 text-xs font-medium tracking-[0.12em] text-[#faf5ec] backdrop-blur-sm transition-colors hover:border-[#e2be76] hover:text-[#e2be76] sm:min-h-[50px] sm:px-6 sm:text-sm"
                >
                  {t.discoverHeritage}
                </button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {scenePhase === "interactive" && (
            <motion.aside
              key="chef-speech"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="hidden max-w-[240px] self-start rounded-xl border border-white/15 bg-[#18100c]/75 px-4 py-3 text-left shadow-lg backdrop-blur-md sm:mt-8 sm:block"
            >
              <p className="text-[10px] font-semibold tracking-[0.2em] text-[#d8b162] uppercase">
                Chef Bruno
              </p>
              <p className="mt-1 font-display text-base leading-snug text-[#faf5ec]">
                &ldquo;{chefDialogue}&rdquo;
              </p>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
