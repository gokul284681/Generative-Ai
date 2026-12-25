"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, Flame, Sparkles, Trophy, X } from "lucide-react";
import {
  CHARACTER_ARC_MAP,
  KINGDOM_QUESTS,
  PlayableCharacterId,
  computeGuardianRank,
} from "@/scenarios/CharacterArcRegistry";
import { useSagaStore } from "@/stores/useSagaStore";

export function GamifyQuestHud() {
  const {
    xp,
    streak,
    completedQuests,
    unlockedArcIds,
    experienceMode,
    triggerCharacterArc,
    setScenario,
  } = useSagaStore();
  const [open, setOpen] = useState(false);

  if (experienceMode === "professional") return null;

  const rank = computeGuardianRank(xp);

  const replayArc = (charId: PlayableCharacterId) => {
    const meta = CHARACTER_ARC_MAP[charId];
    setScenario("WELCOME", charId === "sita" ? "rama" : charId, "confident", `${meta.name} Arc Awakened`);
    triggerCharacterArc({
      characterId: charId,
      actionLabel: `Manual Sanctuary Invocation · ${meta.insureiqRole}`,
      xpGained: 15,
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Open Kingdom Quests & Character Arcs"
        className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-sagaGold/45 bg-gradient-to-r from-royalIndigo/85 to-sapphireDeep px-2.5 py-1.5 text-xs text-sagaWhite shadow hover:border-sagaGold xl:inline-flex"
      >
        <Trophy className="h-3.5 w-3.5 text-sagaGold" />
        <span className="font-semibold text-sagaGold">Lv.{rank.level}</span>
        <span className="tabular-nums text-iceBlue">{xp} XP</span>
        <span className="rounded bg-midnight/80 px-1.5 py-0.5 text-[10px] text-cyan-300">
          {completedQuests.length}/{KINGDOM_QUESTS.length}
        </span>
        <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-300">
          <Flame className="h-3 w-3" />
          {streak}
        </span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-4 pt-16 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="glass-panel w-full max-w-3xl rounded-2xl border border-sagaGold/50 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-paleBlue/20 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-sagaGold">
                  <Sparkles className="h-4 w-4" /> INSUREIQ Gamified Progression
                </div>
                <h2 className="mt-1 font-display text-xl font-bold text-sagaWhite">
                  Level {rank.level} · {rank.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close quest drawer"
                className="rounded-lg border border-paleBlue/25 p-1.5 text-iceBlue hover:border-sagaGold"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* XP & Progress Bar */}
            <div className="mt-4 rounded-xl border border-sagaGold/35 bg-midnight/70 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-sagaWhite">
                  Dharma XP: <strong className="font-mono text-sagaGold">{xp}</strong> / {rank.nextLevelXp}
                </span>
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Flame className="h-3.5 w-3.5" /> Active Action Streak: ×{streak}
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-sapphireDeep">
                <div
                  className="h-full bg-gradient-to-r from-electricBlue via-cyan-400 to-sagaGold transition-all"
                  style={{ width: `${Math.max(8, rank.progressPct)}%` }}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {/* Quests */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-paleBlue">
                  <span>Kingdom Operational Quests</span>
                  <span className="text-sagaGold">
                    {completedQuests.length}/{KINGDOM_QUESTS.length} Complete
                  </span>
                </div>
                <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                  {KINGDOM_QUESTS.map((q) => {
                    const done = completedQuests.includes(q.id);
                    const meta = CHARACTER_ARC_MAP[q.characterId];
                    return (
                      <Link
                        key={q.id}
                        href={q.route}
                        onClick={() => setOpen(false)}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs transition ${
                          done
                            ? "border-emerald-500/45 bg-emerald-500/10 text-emerald-100"
                            : "border-paleBlue/20 bg-midnight/65 text-iceBlue hover:border-sagaGold/55"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <img src={meta.avatar} alt={meta.name} className="h-7 w-7 shrink-0 rounded-full object-cover" />
                          <div className="min-w-0">
                            <div className="truncate font-medium text-sagaWhite">{q.title}</div>
                            <div className="text-[10px] text-paleBlue">{meta.name} · +{q.xp} XP</div>
                          </div>
                        </div>
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <span className="shrink-0 rounded bg-electricBlue/70 px-2 py-0.5 text-[10px] text-white">Go</span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* 7 Character Arcs Collection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-paleBlue">
                  <span>Character Arc Collection</span>
                  <span className="text-cyan-300">{unlockedArcIds.length}/11 Awakened</span>
                </div>
                <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                  {(Object.keys(CHARACTER_ARC_MAP) as PlayableCharacterId[]).map((cid) => {
                    const meta = CHARACTER_ARC_MAP[cid];
                    const unlocked = unlockedArcIds.includes(cid);
                    return (
                      <div
                        key={cid}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs ${
                          unlocked
                            ? "border-sagaGold/45 bg-royalIndigo/35 text-sagaWhite"
                            : "border-paleBlue/15 bg-midnight/50 text-iceBlue/75"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <img src={meta.avatar} alt={meta.name} className="h-8 w-8 shrink-0 rounded-full border border-sagaGold/50 object-cover" />
                          <div className="min-w-0">
                            <div className="truncate font-semibold">
                              {meta.name} <span className="text-[11px] font-normal text-sagaGold">({meta.title})</span>
                            </div>
                            <div className="truncate text-[10px] text-iceBlue/80">{meta.insureiqRole}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => replayArc(cid)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sagaGold/40 bg-midnight/80 px-2 py-1 text-[10px] font-medium text-sagaGold hover:bg-sagaGold hover:text-midnight"
                        >
                          <Award className="h-3 w-3" /> Invoke
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
