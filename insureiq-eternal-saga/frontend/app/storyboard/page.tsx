"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Box, Compass, MapPin, Sparkles } from "lucide-react";
import { AnimatronicCharacterStage } from "@/characters/AnimatronicCharacterStage";
import { AppShell } from "@/components/layout/AppShell";
import storyboardData from "@/data/ramayana-storyboard.json";
import { CharacterId } from "@/scenarios/ScenarioEngine";
import { PlayableCharacterId } from "@/scenarios/CharacterArcRegistry";
import { useSagaStore } from "@/stores/useSagaStore";

type TabKey = "kandas" | "characters" | "places";

// Deterministic radial display nudges for clustered northern UP stops so every pin is cleanly separated
const PIN_OFFSETS: Record<number, { dx: number; dy: number }> = {
  1: { dx: 0.0, dy: -6.5 },   // Ayodhya
  2: { dx: 3.5, dy: 2.0 },    // Siddhashrama
  3: { dx: 3.0, dy: -2.5 },   // Mithila
  4: { dx: -6.0, dy: 0.5 },   // Shringaverapura
  5: { dx: 2.5, dy: 5.5 },    // Prayaga
  6: { dx: -4.5, dy: 7.5 },   // Chitrakoot
  14: { dx: 7.5, dy: -5.0 },  // Nandigram
  15: { dx: -6.0, dy: -4.0 }, // Valmiki Ashram
};

export default function RamayanaStoryboardPage() {
  const { reducedMotion, triggerCharacterArc, setScenario } = useSagaStore();
  const [activeTab, setActiveTab] = useState<TabKey>("kandas");
  const [selectedKandaId, setSelectedKandaId] = useState<number>(1);
  const [selectedCharacterId, setSelectedCharacterId] = useState<string>("rama");
  const [selectedPlaceOrder, setSelectedPlaceOrder] = useState<number>(1);
  const [showChar3d, setShowChar3d] = useState<boolean>(true);

  const activeKanda =
    storyboardData.kandas.find((k) => k.id === selectedKandaId) || storyboardData.kandas[0];

  const activeCharacter =
    storyboardData.characters.find((c) => c.id === selectedCharacterId) || storyboardData.characters[0];

  const activePlace =
    storyboardData.places.find((p) => p.order === selectedPlaceOrder) || storyboardData.places[0];

  const projectPoint = (lat: number, lng: number, order?: number) => {
    const baseX = ((lng - 72) / (88 - 72)) * 82 + 9;
    const baseY = ((28 - lat) / (28 - 5.5)) * 72 + 8;
    const nudge = order ? PIN_OFFSETS[order] : undefined;
    return {
      x: baseX + (nudge?.dx || 0),
      y: baseY + (nudge?.dy || 0),
    };
  };

  const routePath = storyboardData.places
    .map((p, idx) => {
      const pt = projectPoint(p.lat, p.lng, p.order);
      return `${idx === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <AppShell
      title="Sacred Journey — INSUREIQ × Ramayana Storyboard"
      description="Explore all 7 Kandas, 10 Character Arcs mapped to AI agent roles, and 15 Sacred Locations with dedicated artwork."
      actions={
        <div className="flex gap-1.5 rounded-xl border border-paleBlue/25 bg-sapphireDeep/90 p-1">
          {(["kandas", "characters", "places"] as TabKey[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                activeTab === tab
                  ? "bg-electricBlue text-white shadow"
                  : "text-iceBlue hover:text-sagaWhite"
              }`}
            >
              {tab === "kandas" ? "7 Kandas Journey" : tab === "characters" ? "Character Arcs" : "15 Sacred Places"}
            </button>
          ))}
        </div>
      }
    >
      <AnimatePresence mode="wait">
        {activeTab === "kandas" && (
          <motion.section
            key="kandas"
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 gap-5 lg:grid-cols-12"
          >
            <div className="space-y-2.5 lg:col-span-4">
              {storyboardData.kandas.map((kanda) => {
                const isActive = kanda.id === selectedKandaId;
                return (
                  <button
                    key={kanda.id}
                    type="button"
                    onClick={() => setSelectedKandaId(kanda.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                      isActive
                        ? "insureiq-glass border-sagaGold/80 bg-royalIndigo/60"
                        : "border-paleBlue/20 bg-sapphireDeep/65 hover:border-sapphire/55"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-cyan-300">KANDA 0{kanda.id}</span>
                      <span className="rounded-full border border-sagaGold/40 bg-sagaGold/15 px-2 py-0.5 text-[10px] text-sagaGold">
                        {kanda.insureiqStage}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-semibold text-sagaWhite">{kanda.name}</h3>
                    <p className="text-xs text-paleBlue">{kanda.englishTitle}</p>
                  </button>
                );
              })}
            </div>

            <div className="insureiq-glass flex flex-col overflow-hidden lg:col-span-8">
              <div className="relative h-64 w-full bg-midnight sm:h-72">
                <img
                  src={activeKanda.heroImage}
                  alt={activeKanda.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/45 to-transparent" />
                <div className="absolute bottom-4 left-6 right-6 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <span className="font-mono text-xs uppercase text-sagaGold">
                      INSUREIQ Module: {activeKanda.insureiqStage}
                    </span>
                    <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                      {activeKanda.name} — {activeKanda.englishTitle}
                    </h2>
                  </div>
                  <Link
                    href={activeKanda.route}
                    className="btn-gold-shimmer inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs"
                  >
                    Open Module <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="space-y-5 p-6">
                <p className="text-sm leading-relaxed text-iceBlue">{activeKanda.summary}</p>
                <div>
                  <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                    Key Narrative Milestones
                  </h4>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {activeKanda.keyMilestones.map((m, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl border border-paleBlue/20 bg-midnight/65 p-3 text-xs text-sagaWhite"
                      >
                        <span className="mt-0.5 font-mono text-sagaGold">0{idx + 1}</span>
                        <span>{m}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.section>
        )}

        {activeTab === "characters" && (
          <motion.section
            key="characters"
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 gap-5 lg:grid-cols-12"
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-5">
              {storyboardData.characters.map((char) => {
                const selected = char.id === selectedCharacterId;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => setSelectedCharacterId(char.id)}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                      selected
                        ? "insureiq-glass border-sagaGold bg-royalIndigo/60"
                        : "border-paleBlue/20 bg-sapphireDeep/65 hover:border-cyan-400/50"
                    }`}
                  >
                    <img
                      src={char.avatar}
                      alt={char.name}
                      className="h-11 w-11 shrink-0 rounded-full border border-sagaGold/55 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold leading-tight text-sagaWhite">{char.name}</p>
                      <p className="truncate text-[11px] text-cyan-300">{char.title}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="insureiq-glass flex flex-col gap-5 p-6 lg:col-span-7">
              <div className="flex flex-col items-center gap-5 md:flex-row">
                <img
                  src={activeCharacter.avatar}
                  alt={activeCharacter.name}
                  className="h-36 w-36 shrink-0 rounded-2xl border-2 border-sagaGold/60 object-cover shadow-2xl"
                />
                <div className="flex-1 space-y-2.5">
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 text-xs text-cyan-200">
                      {activeCharacter.insureiqRole}
                    </span>
                    <span
                      className={`rounded-full border px-3 py-1 text-xs ${
                        activeCharacter.alignment === "Dharma"
                          ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                          : "border-rose-500/35 bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {activeCharacter.alignment}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-sagaWhite sm:text-3xl">
                    {activeCharacter.name}{" "}
                    <span className="text-lg font-normal text-sagaGold">({activeCharacter.title})</span>
                  </h2>
                  <p className="text-sm leading-relaxed text-iceBlue">{activeCharacter.arc}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowChar3d((s) => !s)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-midnight/75 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:border-sagaGold"
                    >
                      <Box className="h-3.5 w-3.5" /> {showChar3d ? "Hide Live 3D Rig" : "Inspect Live 3D .glb Rig"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const cid = activeCharacter.id as PlayableCharacterId;
                        setScenario("SUCCESS", cid as CharacterId, "celebrating", `Awakened ${activeCharacter.name}`);
                        triggerCharacterArc({
                          characterId: cid,
                          actionLabel: `Storyboard Arc Awakened · ${activeCharacter.insureiqRole}`,
                          xpGained: 20,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sagaGold/60 bg-sagaGold/20 px-3 py-1.5 text-xs font-semibold text-sagaGold hover:bg-sagaGold hover:text-midnight"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Trigger Character Arc (+20 XP)
                    </button>
                  </div>
                </div>
              </div>

              {showChar3d && (
                <div className="w-full border-t border-paleBlue/20 pt-4">
                  <div className="mb-2 flex items-center justify-between text-[11px] text-paleBlue">
                    <span>Compiled Animatronic 3D Model: <code className="text-sagaGold">/assets/exports/characters/{activeCharacter.id}.glb</code></span>
                    <span className="text-emerald-300">Cursor-Tracking Eye &amp; Body Rig</span>
                  </div>
                  <AnimatronicCharacterStage character={activeCharacter.id as CharacterId} height={240} compact />
                </div>
              )}
            </div>
          </motion.section>
        )}

        {activeTab === "places" && (
          <motion.section
            key="places"
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-5"
          >
            {/* Interactive Lat/Lng Route Map + Dedicated Selected Scene Preview */}
            <div className="insureiq-glass grid gap-5 p-5 lg:grid-cols-12">
              <div className="relative h-96 overflow-hidden rounded-2xl border border-paleBlue/25 bg-gradient-to-b from-midnight via-sapphireDeep to-royalIndigo/60 lg:col-span-7">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                  <path d={routePath} fill="none" stroke="#D5B77C" strokeWidth="0.6" strokeDasharray="1.5 1.2" opacity="0.7" />
                </svg>
                {storyboardData.places.map((pl) => {
                  const pt = projectPoint(pl.lat, pl.lng, pl.order);
                  const active = pl.order === selectedPlaceOrder;
                  return (
                    <button
                      key={pl.order}
                      type="button"
                      onClick={() => setSelectedPlaceOrder(pl.order)}
                      style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                      title={`${pl.order}. ${pl.name}`}
                      className={`absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border text-[10px] font-bold transition ${
                        active
                          ? "z-20 scale-125 border-white bg-sagaGold text-midnight shadow-[0_0_16px_rgba(245,183,49,0.8)]"
                          : "border-cyan-400/70 bg-midnight/90 text-cyan-200 hover:scale-110"
                      }`}
                    >
                      {pl.order}
                    </button>
                  );
                })}
                <div className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-midnight/85 px-2.5 py-1 text-[11px] text-sagaGold">
                  <Compass className="h-3.5 w-3.5" /> Plotted across 15 Sacred Stops (Ayodhya 26.79°N → Lanka 6.93°N)
                </div>
              </div>

              <div className="flex flex-col justify-between space-y-3 lg:col-span-5">
                <div className="relative h-44 overflow-hidden rounded-xl border border-paleBlue/25">
                  <img src={activePlace.image} alt={activePlace.name} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-midnight via-transparent to-transparent" />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-sagaGold/45 bg-midnight/85 px-2.5 py-0.5 font-mono text-[11px] text-sagaGold">
                    <MapPin className="h-3 w-3" /> STOP #{String(activePlace.order).padStart(2, "0")}
                  </span>
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-sagaWhite">{activePlace.name}</h2>
                  <p className="font-mono text-xs text-cyan-300">
                    {activePlace.modernLocation} ({activePlace.lat.toFixed(4)}°N, {activePlace.lng.toFixed(4)}°E)
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-iceBlue">{activePlace.significance}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {storyboardData.places.map((place) => (
                <button
                  key={place.order}
                  type="button"
                  onClick={() => setSelectedPlaceOrder(place.order)}
                  className={`insureiq-glass flex flex-col overflow-hidden text-left transition-all ${
                    place.order === selectedPlaceOrder ? "border-sagaGold" : ""
                  }`}
                >
                  <div className="relative h-40 w-full bg-midnight">
                    <img src={place.image} alt={place.name} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-midnight/90 via-transparent to-transparent" />
                    <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                      <span className="shrink-0 rounded-full border border-sagaGold/40 bg-midnight/85 px-2.5 py-0.5 font-mono text-[11px] text-sagaGold">
                        STOP #{String(place.order).padStart(2, "0")}
                      </span>
                      <span className="max-w-[58%] truncate rounded-full border border-cyan-400/35 bg-midnight/85 px-2.5 py-0.5 text-[11px] text-cyan-300">
                        {place.kanda}
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-display text-base font-bold text-sagaWhite">{place.name}</h3>
                    <p className="mb-2 text-[11px] text-paleBlue">
                      {place.modernLocation} ({place.lat.toFixed(2)}°N, {place.lng.toFixed(2)}°E)
                    </p>
                    <p className="text-xs leading-relaxed text-iceBlue/85">{place.significance}</p>
                  </div>
                </button>
              ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
