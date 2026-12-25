"use client";

import React, { Suspense, useEffect } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import type {
  AppPhase,
  ChefAnimationState,
  DiningTable,
  MansionZoneId,
  RuntimeCapabilities,
  ScenePhase,
} from "@/types/restroverse";
import { GrandRestroverseWorld } from "./GrandRestroverseWorld";
import { ChefBrunoModel } from "./ChefBrunoModel";
import { ChettinadStaff } from "./ChettinadStaff";
import { InteractiveTables3D } from "./InteractiveTables3D";
import { CinematicCameraRig } from "./CinematicCameraRig";
import { SceneErrorBoundary } from "./SceneErrorBoundary";
import { WebGLFallback } from "./WebGLFallback";

interface RestroverseCanvasProps {
  appPhase: AppPhase;
  scenePhase: ScenePhase;
  activeZone: MansionZoneId;
  chefAnim: ChefAnimationState;
  capabilities: RuntimeCapabilities;
  isCtaHovered: boolean;
  doorsOpen: boolean;
  lightsProgress: number;
  reducedMotion: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  tables: DiningTable[];
  selectedTableId: string | null;
  sessionId: string;
  onSelectTable3D: (id: string) => void;
  onSceneReady: () => void;
  onChefClick: () => void;
}

function ReadyNotifier({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
}

export function RestroverseCanvas({
  appPhase,
  scenePhase,
  activeZone,
  chefAnim,
  capabilities,
  isCtaHovered,
  doorsOpen,
  lightsProgress,
  reducedMotion,
  pointerRef,
  tables,
  selectedTableId,
  sessionId,
  onSelectTable3D,
  onSceneReady,
  onChefClick,
}: RestroverseCanvasProps) {
  if (!capabilities.webglSupported) {
    return <WebGLFallback reason="WebGL unavailable; displaying illustrated architectural fallback." />;
  }

  // Chef Bruno stands unobstructed in front of the right teak pillar in Phase 1,
  // then acts as virtual guide inside the Mutram / Takeaway / Dining zones!
  let chefPos: [number, number, number] =
    capabilities.device === "mobile" ? [1.28, 0.41, 1.92] : [2.05, 0.41, 1.85];
  let chefRot: [number, number, number] =
    capabilities.device === "mobile" ? [0, -0.22, 0] : [0, -0.34, 0];

  if (appPhase === "mansion") {
    if (activeZone === "takeaway_counter") {
      chefPos = [3.1, 0.41, -1.2];
      chefRot = [0, -0.45, 0];
    } else if (activeZone === "dining_hall") {
      chefPos = [2.4, 0.41, -8.8];
      chefRot = [0, -0.35, 0];
    } else if (activeZone !== "facade" && activeZone !== "thinnai") {
      chefPos = [1.55, 0.41, -4.6];
      chefRot = [0, -0.45, 0];
    }
  } else if (appPhase === "takeaway") {
    chefPos = [3.05, 0.41, -1.25];
    chefRot = [0, -0.48, 0];
  } else if (appPhase === "dine-in") {
    chefPos = [2.65, 0.41, -8.5];
    chefRot = [0, -0.42, 0];
  }

  return (
    <div className="fixed inset-0 z-0 h-full w-full">
      <SceneErrorBoundary fallback={<WebGLFallback reason="3D renderer recovered to fallback." />}>
        <Canvas
          shadows={capabilities.qualityTier !== "low"}
          dpr={capabilities.dpr}
          camera={{ position: [-2.4, 3.25, 14.4], fov: capabilities.device === "mobile" ? 50 : 44, near: 0.1, far: 120 }}
          gl={{
            antialias: capabilities.qualityTier !== "low",
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
        >
          <Suspense fallback={null}>
            <Environment resolution={256} frames={1}>
              <Lightformer form="rect" intensity={1.8} color="#eef5fc" position={[0, 10, 4]} rotation={[Math.PI / 2, 0, 0]} scale={[20, 20, 1]} />
              <Lightformer form="circle" intensity={1.4} color="#fff2dc" position={[8, 7, 8]} scale={7} />
              <Lightformer form="rect" intensity={0.9} color="#e8dcc8" position={[-8, 3, 2]} scale={[8, 5, 1]} />
            </Environment>

            <GrandRestroverseWorld
              doorsOpen={doorsOpen || appPhase !== "entry"}
              isCtaHovered={isCtaHovered}
              lightsProgress={lightsProgress}
              qualityTier={capabilities.qualityTier}
              reducedMotion={reducedMotion}
              pointerRef={pointerRef}
            />

            <ChettinadStaff />

            <InteractiveTables3D
              tables={tables}
              selectedTableId={selectedTableId}
              sessionId={sessionId}
              visible={appPhase === "dine-in" || (appPhase === "mansion" && activeZone === "dining_hall")}
              onSelectTable={onSelectTable3D}
            />

            <ChefBrunoModel
              animationState={chefAnim}
              position={chefPos}
              rotation={chefRot}
              scale={1.06}
              pointerRef={pointerRef}
              isCtaHovered={isCtaHovered}
              reducedMotion={reducedMotion}
              onChefClick={onChefClick}
            />

            {capabilities.qualityTier !== "low" && (
              <ContactShadows
                position={[0, 0.412, 1.4]}
                opacity={0.32}
                scale={14}
                blur={2.0}
                far={3.0}
                resolution={256}
                color="#261a12"
              />
            )}

            <CinematicCameraRig
              appPhase={appPhase}
              scenePhase={scenePhase}
              activeZone={activeZone}
              device={capabilities.device}
              pointerRef={pointerRef}
              reducedMotion={reducedMotion}
              isCtaHovered={isCtaHovered}
            />

            <ReadyNotifier onReady={onSceneReady} />
          </Suspense>
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
}
