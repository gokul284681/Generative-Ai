"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, CheckCircle2, ShieldCheck, Trophy } from "lucide-react";
import { apiFetch } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { CharacterAvatarRenderer } from "@/character-engine/CharacterAvatarRenderer";

interface GamificationData {
  policy_notice: string;
  profile: { id: string; full_name: string; xp: number; level: number; next_level_xp: number };
  badges: { id: string; name: string; character: string; principle: string; earned: boolean }[];
  missions: {
    id: string;
    title: string;
    category: string;
    reward_principle: string;
    xp_reward: number;
    assigned_character: string;
    description: string;
    quiz_question: string;
    quiz_options: string[];
    completed: boolean;
  }[];
  leaderboard: { id: string; full_name: string; role: string; xp: number; level: number }[];
}

export default function GamificationPage() {
  const qc = useQueryClient();
  const { triggerReaction } = useAppStore();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  const { data } = useQuery({
    queryKey: ["gamification"],
    queryFn: () => apiFetch<GamificationData>("/gamification/dashboard"),
  });

  const completeMut = useMutation({
    mutationFn: ({ id, option }: { id: string; option: number }) =>
      apiFetch<{ passed: boolean; message?: string; xp_awarded: number }>(
        `/gamification/missions/${id}/complete`,
        {
          method: "POST",
          body: JSON.stringify({ selected_option_index: option }),
        }
      ),
    onSuccess: (res, vars) => {
      if (res.passed) {
        setFeedback((prev) => ({
          ...prev,
          [vars.id]: `Passed! +${res.xp_awarded} Quality XP awarded.`,
        }));
        qc.invalidateQueries({ queryKey: ["gamification"] });
        triggerReaction({
          event: "learning_mission_completed",
          character: "Pikachu",
          franchise: "Pokémon",
          state: "celebration",
          message: `Pikachu & Jigglypuff celebrate! Quality mission completed (+${res.xp_awarded} XP).`,
        });
      } else {
        setFeedback((prev) => ({
          ...prev,
          [vars.id]: res.message || "Try again!",
        }));
      }
    },
  });

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Gamification & Quality Learning Academy"
        subtitle="Pikachu, Eevee, Charizard, Bulbasaur, Squirtle, Lucario & Snorlax reward accuracy, compliance, and collaboration — never rushed decisions."
        franchise="Pokémon"
        characterName="Pikachu"
        state="celebration"
      />

      <div className="flex items-center gap-2.5 rounded-2xl border border-yellow-500/30 bg-yellow-500/10 p-4 text-xs text-yellow-200">
        <ShieldCheck className="h-5 w-5 shrink-0 text-yellow-400" />
        <span>{data?.policy_notice}</span>
      </div>

      {/* Player Level & Badges */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-xs text-slate-400">Your Progression</div>
          <div className="mt-1 text-2xl font-black text-yellow-400">
            Level {data?.profile.level || 1} • {data?.profile.xp || 0} XP
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-yellow-500"
              style={{
                width: `${Math.min(
                  100,
                  ((data?.profile.xp || 0) / (data?.profile.next_level_xp || 300)) * 100
                )}%`,
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:col-span-2 sm:grid-cols-4">
          {(data?.badges || []).map((b) => (
            <div
              key={b.id}
              className={`flex flex-col items-center rounded-2xl border p-3 text-center text-xs ${
                b.earned
                  ? "border-yellow-500/40 bg-yellow-500/10"
                  : "border-slate-800 opacity-50"
              }`}
            >
              <CharacterAvatarRenderer characterName={b.character} franchise="Pokémon" state={b.earned ? "celebration" : "inactive"} size="sm" />
              <div className="mt-2 font-bold">{b.name}</div>
              <div className="text-[10px] text-slate-400">{b.principle}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Learning Missions */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Award className="h-4 w-4 text-yellow-400" /> Interactive Quality Missions
          </h2>
          {(data?.missions || []).map((m) => (
            <div
              key={m.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <CharacterAvatarRenderer characterName={m.assigned_character} franchise="Pokémon" state={m.completed ? "success" : "idle"} size="sm" />
                  <div>
                    <div className="text-sm font-bold">{m.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {m.category} • Principle: {m.reward_principle} • +{m.xp_reward} XP
                    </div>
                  </div>
                </div>
                {m.completed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                  </span>
                )}
              </div>

              <p className="mt-3 text-xs text-slate-400">{m.description}</p>
              <div className="mt-3 rounded-xl bg-slate-950/60 p-3 text-xs">
                <div className="font-semibold text-slate-200">{m.quiz_question}</div>
                <div className="mt-2 space-y-1.5">
                  {m.quiz_options.map((opt, idx) => (
                    <label key={idx} className="flex cursor-pointer items-center gap-2 text-slate-300">
                      <input
                        type="radio"
                        name={m.id}
                        checked={answers[m.id] === idx}
                        onChange={() => setAnswers((p) => ({ ...p, [m.id]: idx }))}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[11px] text-yellow-400">{feedback[m.id] || ""}</span>
                  <button
                    disabled={answers[m.id] === undefined}
                    onClick={() => completeMut.mutate({ id: m.id, option: answers[m.id] })}
                    className="rounded-xl bg-yellow-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-yellow-500 disabled:opacity-40"
                  >
                    Submit Answer
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold">
            <Trophy className="h-4 w-4 text-yellow-400" /> Quality & Learning Leaderboard
          </h2>
          <div className="space-y-2 text-xs">
            {(data?.leaderboard || []).map((u, idx) => (
              <div key={u.id} className="flex items-center justify-between rounded-xl border border-slate-800 p-2.5">
                <div>
                  <span className="mr-2 font-mono font-bold text-yellow-400">#{idx + 1}</span>
                  <span className="font-semibold">{u.full_name}</span>
                </div>
                <span className="font-mono text-slate-400">{u.xp} XP</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
