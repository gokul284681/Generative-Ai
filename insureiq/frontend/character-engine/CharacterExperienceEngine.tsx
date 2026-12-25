"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { EyeOff, Maximize2, Minimize2, ShieldCheck, Sparkles } from "lucide-react";
import { apiFetch, WS_BASE } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";
import { getFranchiseTheme } from "@/themes/franchiseThemes";
import { CharacterAvatarRenderer } from "./CharacterAvatarRenderer";
import { ScreenMappingItem } from "./types";

function resolveScreenForPath(pathname: string, mappings: ScreenMappingItem[]): ScreenMappingItem | undefined {
  // Exact match first, then prefix match
  const exact = mappings.find((m) => m.route.split("?")[0] === pathname);
  if (exact) return exact;
  return mappings.find((m) => m.route !== "/" && pathname.startsWith(m.route.split("?")[0]));
}

export function CharacterExperienceEngine() {
  const pathname = usePathname();
  const {
    token,
    screenMappings,
    setScreenMappings,
    activeReaction,
    triggerReaction,
    reducedMotion,
    companionsVisible,
    setCompanionsVisible,
    companionsMinimized,
    setCompanionsMinimized,
  } = useAppStore();

  // Load configurable character-to-screen mappings once authenticated or on mount
  useEffect(() => {
    let active = true;
    apiFetch<{ screens: ScreenMappingItem[] }>("/characters/mappings")
      .then((res) => {
        if (active && res.screens) setScreenMappings(res.screens);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [setScreenMappings, token]);

  // Connect WebSocket event stream for real-time backend character reactions
  useEffect(() => {
    if (!token) return;
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(WS_BASE);
      ws.onmessage = (evt) => {
        try {
          const payload = JSON.parse(evt.data);
          if (payload?.event && payload?.character) {
            triggerReaction({
              event: payload.event,
              character: payload.character,
              state: payload.state || "processing",
              message: payload.message || "",
            });
          }
        } catch {
          // ignore malformed ws frame
        }
      };
    } catch {
      // silent fallback when WS unavailable
    }
    return () => {
      ws?.close();
    };
  }, [token, triggerReaction]);

  // Automatically shift active character context when screen changes
  const matchedScreen = resolveScreenForPath(pathname, screenMappings);
  useEffect(() => {
    if (!matchedScreen) return;
    const primary = matchedScreen.primary_characters[0] || "Mickey Mouse";
    triggerReaction({
      event: "screen_changed",
      character: primary,
      franchise: matchedScreen.franchise,
      state: "assistance",
      message: `${matchedScreen.primary_characters.join(" & ")} active for ${matchedScreen.title}.`,
    });
  }, [pathname, matchedScreen?.screen_id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!companionsVisible || pathname === "/login") {
    return null;
  }

  const activeFranchise =
    matchedScreen?.franchise || activeReaction.franchise || "Mickey Mouse and Friends";
  const theme = getFranchiseTheme(activeFranchise);
  const placement = matchedScreen?.placement || "floating_companion";

  return (
    <aside
      aria-label="InsureIQ Character Experience Companion"
      className="fixed bottom-4 right-4 z-40 max-w-sm"
    >
      <AnimatePresence mode="wait">
        {companionsMinimized ? (
          <motion.button
            key="minimized"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            onClick={() => setCompanionsMinimized(false)}
            className="flex items-center gap-2.5 rounded-full border border-slate-700/70 bg-slate-900/95 px-3.5 py-2 text-xs font-medium text-slate-100 shadow-2xl backdrop-blur"
          >
            <CharacterAvatarRenderer
              characterName={activeReaction.character}
              franchise={activeFranchise}
              state={activeReaction.state}
              size="sm"
              reducedMotion={reducedMotion}
            />
            <span>{activeReaction.character}</span>
            <Maximize2 className="h-3.5 w-3.5 text-slate-400" />
          </motion.button>
        ) : (
          <motion.div
            key="expanded"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="glass-panel w-80 rounded-2xl border border-slate-300/60 p-3.5 shadow-2xl dark:border-slate-700/70"
            style={{ borderTop: `3px solid ${theme.accentHex}` }}
          >
            <div className="flex items-start gap-3">
              <CharacterAvatarRenderer
                characterName={activeReaction.character}
                franchise={activeFranchise}
                state={activeReaction.state}
                size="md"
                reducedMotion={reducedMotion}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {activeReaction.character}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setCompanionsMinimized(true)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      title="Minimize companion"
                      aria-label="Minimize character companion"
                    >
                      <Minimize2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setCompanionsVisible(false)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      title="Hide character companions"
                      aria-label="Hide character companions"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${theme.badgeBg} ${theme.badgeText}`}
                  >
                    {activeFranchise}
                  </span>
                  <span className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {activeReaction.state}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeReaction.message}
                </p>

                <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/70 pt-2 text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3 w-3" style={{ color: theme.accentHex }} />
                    Slot: {placement.replace(/_/g, " ")}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400"
                    title="Placeholder renderer active; authorized franchise artwork can be dropped into /shared-assets/licensed-characters/"
                  >
                    <ShieldCheck className="h-3 w-3" />
                    Asset Pending
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  );
}
