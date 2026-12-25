"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles, useGLTF } from "@react-three/drei";
import { ArrowRight, Compass, FastForward, Flame, ShieldCheck, Sparkles as SparkleIcon, Trophy } from "lucide-react";
import * as THREE from "three";
import { AnimatronicCharacterStage } from "@/characters/AnimatronicCharacterStage";
import { CharacterArcOverlay } from "@/components/gamify/CharacterArcOverlay";
import { CHARACTER_ARC_MAP, PlayableCharacterId, computeGuardianRank } from "@/scenarios/CharacterArcRegistry";
import { CharacterId } from "@/scenarios/ScenarioEngine";
import { useSagaStore } from "@/stores/useSagaStore";

const SCENES = [
  {
    id: 1,
    chapter: "Act I · Sanctuary Hall Ignition",
    title: "INSUREIQ — Living Temple of Intelligence",
    subtitle: "Spotlights sweep across carved ancient colonnades as the subterranean river awakens every guardian plinth.",
  },
  {
    id: 2,
    chapter: "Act II · Guardians Awaken",
    title: "Animatronic Precision Meets Enterprise Truth",
    subtitle: "Rama's bow ignites orchestration while Sita, Hanuman, and Lakshmana synchronize across 24 operational halls.",
  },
  {
    id: 3,
    chapter: "Act III · Ram Setu Subterranean Stream",
    title: "Traceable Evidence Across Every Stage",
    subtitle: "Every document intake, OCR page box, validation rule, and human approval awards Dharma XP and unlocks Character Arcs.",
  },
  {
    id: 4,
    chapter: "Act IV · Gamified Saga Ready",
    title: "INSUREIQ – THE ETERNAL SAGA",
    subtitle: "Enter the Kingdom: Explore 24 interactive workflows, earn Quest Ranks, and command 7 3D Guardians.",
  },
];

const SANCTUARY_PEDESTALS: Array<{ id: CharacterId; label: string; tag: string }> = [
  { id: "rama", label: "Lord Rama", tag: "Center Dais · Orchestrator" },
  { id: "hanuman", label: "Lord Hanuman", tag: "Left Plinth · OCR & Intake" },
  { id: "sita", label: "Goddess Sita", tag: "Left Shrine · Dharma Grace" },
  { id: "lakshmana", label: "Lakshmana", tag: "Right Shrine · Precision Shield" },
];

function SanctuaryHallDioramaModel({ reducedMotion }: { reducedMotion: boolean }) {
  const gltf = useGLTF("/assets/exports/environments/sanctuary_diorama_hall.glb");
  const scene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const ref = React.useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (!ref.current || reducedMotion) return;
    ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.28) * 0.25 + delta * 0.01;
  });
  return (
    <group ref={ref} position={[0, -1.25, 0]} scale={0.58}>
      <primitive object={scene} />
    </group>
  );
}

export default function CosmicOpeningPage() {
  const router = useRouter();
  const {
    token,
    introSeen,
    setIntroSeen,
    reducedMotion,
    experienceMode,
    xp,
    streak,
    setScenario,
    triggerCharacterArc,
  } = useSagaStore();

  const [sceneIdx, setSceneIdx] = useState(introSeen || reducedMotion || experienceMode === "professional" ? 3 : 0);
  const [selectedPedestal, setSelectedPedestal] = useState<CharacterId>("rama");
  const [stageView, setStageView] = useState<"guardian" | "hall">("guardian");

  useEffect(() => {
    setScenario("WELCOME", selectedPedestal, "confident", "Sanctuary Loading Hall ignited.");
  }, [selectedPedestal, setScenario]);

  useEffect(() => {
    if (reducedMotion || experienceMode === "professional" || sceneIdx >= 3) return;
    const timer = setTimeout(() => setSceneIdx((i) => Math.min(3, i + 1)), 2200);
    return () => clearTimeout(timer);
  }, [sceneIdx, reducedMotion, experienceMode]);

  const awakenPedestal = (id: CharacterId) => {
    setSelectedPedestal(id);
    setStageView("guardian");
    const meta = CHARACTER_ARC_MAP[id as PlayableCharacterId];
    setScenario("ACTION_STARTED", id, "confident", `Awakened ${meta.name} on Sanctuary Plinth`);
    triggerCharacterArc({
      characterId: id,
      actionLabel: `Sanctuary Shrine Awakened · ${meta.insureiqRole}`,
      xpGained: 20,
    });
  };

  const enterDestination = () => {
    setIntroSeen(true);
    triggerCharacterArc({
      characterId: selectedPedestal,
      actionLabel: "Crossed the Temple Bridge into INSUREIQ",
      xpGained: 25,
    });
    router.push(token ? "/dashboard" : "/login");
  };

  const current = SCENES[sceneIdx];
  const loadingPct = Math.round(((sceneIdx + 1) / SCENES.length) * 100);
  const rank = computeGuardianRank(xp);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-between overflow-hidden bg-midnight px-6 py-6">
      {/* Main Reference Image Backdrop: Monumental Indoor Animatronic Temple Hall */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <img
          src="/assets/backgrounds/sanctuary_main_loading.jpg"
          alt="INSUREIQ Animatronic Ramayana Temple Hall"
          className="bg-animated-hero h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-midnight/70 via-midnight/45 to-midnight/92" />
      </div>

      {/* Top Header Bar */}
      <header className="relative z-10 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src="/assets/brand/insureiq_logo_emblem.png"
            alt="INSUREIQ Emblem"
            className="h-11 w-11 rounded-xl border border-sagaGold/70 bg-midnight/85 object-cover shadow-lg"
          />
          <div>
            <div className="font-display text-base font-bold tracking-widest text-sagaWhite">INSUREIQ</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-sagaGold">
              Eternal Sanctuary · Gamified Edition
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-xl border border-sagaGold/50 bg-midnight/80 px-3 py-1.5 text-xs backdrop-blur-md">
            <Trophy className="h-3.5 w-3.5 text-sagaGold" />
            <span className="font-semibold text-sagaGold">Lv.{rank.level}</span>
            <span className="font-mono text-iceBlue">{xp} XP</span>
            <span className="inline-flex items-center gap-0.5 text-amber-300">
              <Flame className="h-3 w-3" />×{streak}
            </span>
          </div>

          {sceneIdx < 3 && (
            <button
              type="button"
              onClick={() => setSceneIdx(3)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-paleBlue/35 bg-sapphireDeep/85 px-3 py-1.5 text-xs text-iceBlue hover:border-sagaGold"
            >
              <FastForward className="h-3.5 w-3.5" /> Skip Loading
            </button>
          )}
          <Link
            href={token ? "/dashboard" : "/login"}
            onClick={() => setIntroSeen(true)}
            className="btn-gold-shimmer inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs shadow"
          >
            {token ? "Return to Ayodhya" : "Sign In"}
          </Link>
        </div>
      </header>

      {/* Main Staging Grid */}
      <main className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-6 py-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-sagaGold/55 bg-midnight/80 px-3.5 py-1 text-xs font-medium text-sagaGold backdrop-blur-md">
            <SparkleIcon className="h-3.5 w-3.5" />
            <span>{current.chapter} · Sanctuary Ready ({loadingPct}%)</span>
          </div>

          <h1 className="font-display text-3xl font-bold leading-tight tracking-wide text-sagaWhite drop-shadow sm:text-5xl">
            {current.title}
          </h1>
          <p className="max-w-xl rounded-xl border border-paleBlue/15 bg-midnight/55 p-3 text-sm leading-relaxed text-iceBlue backdrop-blur-sm">
            {current.subtitle}
          </p>

          {/* Animated Loading & Chapter Beats */}
          <div className="space-y-2 rounded-2xl border border-sagaGold/35 bg-midnight/75 p-3.5 backdrop-blur-md">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-sagaGold">Sanctuary Realm Initialization</span>
              <span className="font-mono text-cyan-300">{loadingPct}% Synchronized</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-sapphireDeep">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-electricBlue to-sagaGold transition-all duration-500"
                style={{ width: `${loadingPct}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {SCENES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSceneIdx(idx)}
                  className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                    idx === sceneIdx
                      ? "border border-sagaGold bg-sagaGold/25 font-semibold text-sagaGold"
                      : "border border-paleBlue/25 bg-sapphireDeep/70 text-iceBlue/80 hover:text-white"
                  }`}
                >
                  {idx + 1}. {s.chapter.split("·")[1]?.trim()}
                </button>
              ))}
            </div>
          </div>

          {/* Clickable Shrine Pedestals triggering Character Arcs */}
          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-sagaGold">
              Tap Any Shrine Pedestal to Trigger Character Arc (+20 XP)
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SANCTUARY_PEDESTALS.map((ped) => {
                const active = selectedPedestal === ped.id && stageView === "guardian";
                const meta = CHARACTER_ARC_MAP[ped.id as PlayableCharacterId];
                return (
                  <button
                    key={ped.id}
                    type="button"
                    onClick={() => awakenPedestal(ped.id)}
                    className={`insureiq-glass flex items-center gap-2 p-2 text-left text-xs transition ${
                      active ? "border-sagaGold bg-royalIndigo/65 ring-1 ring-sagaGold/70" : "hover:border-cyan-400/60"
                    }`}
                  >
                    <img
                      src={meta.avatar}
                      alt={ped.label}
                      className="h-9 w-9 shrink-0 rounded-full border border-sagaGold/60 object-cover"
                    />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-sagaWhite">{ped.label}</div>
                      <div className="truncate text-[10px] text-cyan-300">{ped.tag.split("·")[1]?.trim()}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={enterDestination}
              className="btn-gold-shimmer inline-flex items-center gap-2 rounded-xl border border-sagaGold/80 px-6 py-3 text-sm shadow-lg transition hover:brightness-110"
            >
              <span>Enter the Kingdom</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <Link
              href="/world-map"
              onClick={() => setIntroSeen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-paleBlue/35 bg-sapphireDeep/80 px-5 py-3 text-sm text-iceBlue backdrop-blur-md hover:border-sagaGold/60"
            >
              <Compass className="h-4 w-4 text-paleBlue" />
              <span>Explore 24 Destinations</span>
            </Link>
          </div>
        </div>

        {/* Right: 3D Sculpture Pedestal & Sanctuary Hall Diorama Viewer */}
        <div className="lg:col-span-5">
          <div className="insureiq-glass p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStageView("guardian")}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    stageView === "guardian"
                      ? "bg-sagaGold text-midnight font-bold"
                      : "border border-paleBlue/25 bg-midnight/75 text-iceBlue"
                  }`}
                >
                  3D Guardian Rig
                </button>
                <button
                  type="button"
                  onClick={() => setStageView("hall")}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    stageView === "hall"
                      ? "bg-cyan-400 text-midnight font-bold"
                      : "border border-paleBlue/25 bg-midnight/75 text-iceBlue"
                  }`}
                >
                  Sanctuary 3D Hall
                </button>
              </div>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" /> Real .glb 3D
              </span>
            </div>

            {stageView === "guardian" ? (
              <AnimatronicCharacterStage character={selectedPedestal} height={340} />
            ) : (
              <div className="relative h-[340px] w-full overflow-hidden rounded-xl border border-sagaGold/35 bg-gradient-to-b from-royalIndigo/40 to-midnight">
                <Canvas camera={{ position: [0, 2.2, 5.4], fov: 44 }}>
                  <hemisphereLight args={["#F5F7FF", "#080D25", 0.9]} />
                  <ambientLight intensity={0.65} color="#D5B77C" />
                  <directionalLight position={[4, 7, 5]} intensity={1.7} color="#FFE4A3" />
                  <pointLight position={[0, -0.4, 2.8]} intensity={1.4} color="#00D4FF" />
                  <Suspense fallback={null}>
                    <Float speed={reducedMotion ? 0 : 0.8} floatIntensity={0.08} rotationIntensity={0.04}>
                      <SanctuaryHallDioramaModel reducedMotion={reducedMotion} />
                    </Float>
                    {!reducedMotion && <Sparkles count={36} scale={6} size={2} speed={0.3} color="#D5B77C" />}
                  </Suspense>
                </Canvas>
                <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between rounded-lg bg-midnight/80 px-2.5 py-1 text-[11px] backdrop-blur">
                  <span className="font-semibold text-sagaGold">Sanctuary Temple Diorama Hall (.glb)</span>
                  <span className="text-cyan-300">Cyan Canal · Gopurams · Plinths</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="relative z-10 flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 border-t border-paleBlue/20 pt-3 text-xs text-iceBlue/80">
        <span>INSUREIQ – The Eternal Saga · Gamified Commercial Insurance Intelligence</span>
        <span>7 Articulated .glb Guardians · 4 3D Diorama Environments · 24 Destinations</span>
      </footer>

      <CharacterArcOverlay />
    </div>
  );
}
