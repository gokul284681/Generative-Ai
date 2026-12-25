"use client";

import React, { Suspense, useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";
import { AnimationStateId } from "./types";

function SpinningEmblem({ color, state }: { color: string; state: AnimationStateId }) {
  const meshRef = React.useRef<THREE.Mesh>(null);
  const speed =
    state === "processing" || state === "searching"
      ? 2.1
      : state === "thinking"
      ? 1.4
      : state === "celebration"
      ? 2.8
      : 0.45;

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * speed;
      meshRef.current.rotation.x += delta * speed * 0.35;
    }
  });

  return (
    <Float speed={2} rotationIntensity={0.4} floatIntensity={0.6}>
      <mesh ref={meshRef}>
        <icosahedronGeometry args={[1.05, 1]} />
        <meshStandardMaterial
          color={color}
          metalness={0.55}
          roughness={0.22}
          wireframe={state === "searching" || state === "thinking"}
        />
      </mesh>
    </Float>
  );
}

export function ThreeCharacterOrb({
  accentHex,
  state,
  reducedMotion,
  label,
}: {
  accentHex: string;
  state: AnimationStateId;
  reducedMotion: boolean;
  label: string;
}) {
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      setWebglReady(Boolean(gl));
    } catch {
      setWebglReady(false);
    }
  }, [reducedMotion]);

  if (!webglReady || reducedMotion) {
    return (
      <div
        className="flex h-28 w-28 items-center justify-center rounded-2xl border border-slate-700/40 bg-slate-900/50 text-xs font-semibold text-slate-300"
        style={{ boxShadow: `0 0 28px -8px ${accentHex}` }}
        aria-label={`${label} 3D stage fallback`}
      >
        <div className="text-center">
          <div
            className="mx-auto mb-1 h-8 w-8 rounded-full border-2"
            style={{ borderColor: accentHex, backgroundColor: `${accentHex}22` }}
          />
          <span className="text-[10px] uppercase tracking-wider opacity-80">
            {reducedMotion ? "Static Mode" : "WebGL Fallback"}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-28 w-28 overflow-hidden rounded-2xl border border-slate-700/40 bg-slate-950/60">
      <Suspense fallback={<div className="h-full w-full animate-pulse bg-slate-800/40" />}>
        <Canvas camera={{ position: [0, 0, 3.2], fov: 45 }}>
          <ambientLight intensity={0.85} />
          <directionalLight position={[3, 3, 4]} intensity={1.4} />
          <SpinningEmblem color={accentHex} state={state} />
        </Canvas>
      </Suspense>
    </div>
  );
}
