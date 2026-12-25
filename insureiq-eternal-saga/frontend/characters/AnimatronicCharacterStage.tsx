"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { CharacterId } from "@/scenarios/ScenarioEngine";
import { FacialExpression, ScenarioState, useSagaStore } from "@/stores/useSagaStore";

interface RigProps {
  character: CharacterId;
  scenarioState: ScenarioState;
  expression: FacialExpression;
  gaze: { x: number; y: number };
  reducedMotion: boolean;
}

/**
 * Applies Disney's 12 Principles of Animation (squash & stretch, anticipation,
 * arcs, follow-through/overlapping action, slow-in/slow-out, secondary action)
 * to our real compiled .glb character rigs and named animatronic facial/body nodes.
 */
function ArticulatedGlbRig({ character, scenarioState, expression, gaze, reducedMotion }: RigProps) {
  const url = `/assets/exports/characters/${character}.glb`;
  const gltf = useGLTF(url);
  const scene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const rootRef = useRef<THREE.Group>(null);
  const blinkTimer = useRef(0);
  const stateStartRef = useRef(0);
  const prevStateRef = useRef<ScenarioState>(scenarioState);

  useFrame((state, delta) => {
    if (!rootRef.current) return;
    const t = state.clock.elapsedTime;
    if (prevStateRef.current !== scenarioState) {
      prevStateRef.current = scenarioState;
      stateStartRef.current = t;
    }
    const stateAge = t - stateStartRef.current;
    const motionScale = reducedMotion ? 0.08 : 1.0;

    // 1. Disney Principle: Squash & Stretch + Anticipation on Root Group
    if (scenarioState === "SUCCESS" || scenarioState === "COMPLETED") {
      const bounce = Math.sin(Math.min(stateAge, 1.2) * Math.PI * 2.5) * Math.exp(-stateAge * 1.8) * 0.09 * motionScale;
      rootRef.current.scale.set(1 - bounce * 0.5, 1 + bounce, 1 - bounce * 0.5);
      rootRef.current.position.y = -0.95 + Math.max(0, bounce) * 0.65;
    } else if (scenarioState === "ACTION_STARTED" || scenarioState === "PROCESSING") {
      rootRef.current.scale.set(
        THREE.MathUtils.lerp(rootRef.current.scale.x, 1.03, 0.1),
        THREE.MathUtils.lerp(rootRef.current.scale.y, 0.96, 0.1),
        THREE.MathUtils.lerp(rootRef.current.scale.z, 1.03, 0.1)
      );
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, -0.97, 0.1);
    } else {
      rootRef.current.scale.set(
        THREE.MathUtils.lerp(rootRef.current.scale.x, 1, 0.08),
        THREE.MathUtils.lerp(rootRef.current.scale.y, 1, 0.08),
        THREE.MathUtils.lerp(rootRef.current.scale.z, 1, 0.08)
      );
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, -0.95, 0.08);
    }

    // 2. Subtle organic breathing & arc sway on torso
    const torso = scene.getObjectByName("torso");
    if (torso) {
      const breathSpeed = scenarioState === "PROCESSING" ? 3.2 : 1.45;
      torso.scale.y = 1 + Math.sin(t * breathSpeed) * 0.02 * motionScale;
      torso.rotation.y = Math.sin(t * 0.72) * 0.045 * motionScale;
      torso.rotation.z = Math.cos(t * 0.55) * 0.02 * motionScale;
    }

    // 3. Cursor-responsive head & eyeball tracking with overlapping follow-through
    const head = scene.getObjectByName("head");
    if (head) {
      const targetYaw = THREE.MathUtils.clamp(gaze.x * 0.42, -0.48, 0.48);
      const targetPitch = THREE.MathUtils.clamp(-gaze.y * 0.24, -0.26, 0.26);
      head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, targetYaw, 0.09);
      head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, targetPitch, 0.09);
    }

    ["left_eye", "right_eye"].forEach((name) => {
      const eye = scene.getObjectByName(name);
      if (eye) {
        eye.rotation.y = THREE.MathUtils.lerp(eye.rotation.y, gaze.x * 0.3, 0.16);
        eye.rotation.x = THREE.MathUtils.lerp(eye.rotation.x, -gaze.y * 0.2, 0.16);
      }
    });

    // 4. Natural eyelid blinking + emotional aperture
    blinkTimer.current += delta;
    const isBlinking = !reducedMotion && blinkTimer.current % 4.1 > 3.94;
    const lidScaleY = isBlinking
      ? 2.45
      : expression === "focused" || expression === "concerned"
      ? 1.25
      : expression === "surprised"
      ? 0.55
      : 0.9;
    ["left_eyelid", "right_eyelid"].forEach((name) => {
      const lid = scene.getObjectByName(name);
      if (lid) lid.scale.y = THREE.MathUtils.lerp(lid.scale.y, lidScaleY, 0.24);
    });

    // 5. Eyebrow angles
    const lBrow = scene.getObjectByName("left_eyebrow");
    const rBrow = scene.getObjectByName("right_eyebrow");
    const browTilt =
      expression === "concerned" || expression === "frustrated"
        ? 0.24
        : expression === "curious" || expression === "happy"
        ? -0.15
        : 0;
    if (lBrow) lBrow.rotation.z = THREE.MathUtils.lerp(lBrow.rotation.z, browTilt, 0.1);
    if (rBrow) rBrow.rotation.z = THREE.MathUtils.lerp(rBrow.rotation.z, -browTilt, 0.1);

    // 6. Jaw speech / celebration articulation
    const jaw = scene.getObjectByName("jaw");
    if (jaw) {
      const jawOpen =
        expression === "explaining" || expression === "celebrating"
          ? Math.abs(Math.sin(t * 5.6)) * 0.18 * motionScale
          : 0;
      jaw.rotation.x = THREE.MathUtils.lerp(jaw.rotation.x, jawOpen, 0.2);
    }

    // 7. Shoulder & arm arcs + follow-through on props
    const lArm = scene.getObjectByName("left_shoulder");
    const rArm = scene.getObjectByName("right_shoulder");
    if (lArm && rArm) {
      if (scenarioState === "PROCESSING") {
        rArm.rotation.x = THREE.MathUtils.lerp(rArm.rotation.x, -0.62 + Math.sin(t * 3.1) * 0.18 * motionScale, 0.12);
        lArm.rotation.x = THREE.MathUtils.lerp(lArm.rotation.x, -0.42, 0.12);
      } else if (scenarioState === "SUCCESS" || scenarioState === "COMPLETED") {
        rArm.rotation.x = THREE.MathUtils.lerp(rArm.rotation.x, -0.92, 0.12);
        lArm.rotation.x = THREE.MathUtils.lerp(lArm.rotation.x, -0.72, 0.12);
      } else if (scenarioState === "WARNING" || scenarioState === "FAILURE") {
        lArm.rotation.x = THREE.MathUtils.lerp(lArm.rotation.x, -0.82, 0.12);
        rArm.rotation.x = THREE.MathUtils.lerp(rArm.rotation.x, -0.18, 0.12);
      } else {
        lArm.rotation.x = THREE.MathUtils.lerp(lArm.rotation.x, Math.sin(t * 1.15) * 0.08 * motionScale, 0.08);
        rArm.rotation.x = THREE.MathUtils.lerp(rArm.rotation.x, -Math.sin(t * 1.15) * 0.08 * motionScale, 0.08);
      }
    }

    // Jatayu articulated multi-segment wings (secondary overlapping wave)
    const lWing = scene.getObjectByName("left_wing");
    const rWing = scene.getObjectByName("right_wing");
    const lWingOut = scene.getObjectByName("left_wing_outer");
    const rWingOut = scene.getObjectByName("right_wing_outer");
    if (lWing && rWing) {
      const amp = scenarioState === "PROCESSING" || scenarioState === "WARNING" ? 0.36 : 0.13;
      const spd = scenarioState === "PROCESSING" ? 3.8 : 1.5;
      const innerAng = Math.sin(t * spd) * amp * motionScale;
      const outerAng = Math.sin(t * spd - 0.55) * amp * 0.78 * motionScale;
      lWing.rotation.z = innerAng;
      rWing.rotation.z = -innerAng;
      if (lWingOut) lWingOut.rotation.z = outerAng;
      if (rWingOut) rWingOut.rotation.z = -outerAng;
    }

    // Hanuman & Vanara Sena tail follow-through
    const tail = scene.getObjectByName("tail_base");
    if (tail) {
      tail.rotation.y = Math.sin(t * 2.2) * 0.32 * motionScale;
      const tip = scene.getObjectByName("tail_tip");
      if (tip) tip.rotation.z = Math.sin(t * 2.2 - 0.6) * 0.25 * motionScale;
    }

    // Jambavan astrolabe rotation
    const astro = scene.getObjectByName("astrolabe_ring");
    if (astro) {
      astro.rotation.y += delta * (scenarioState === "PROCESSING" ? 1.9 : 0.5) * motionScale;
    }

    // Secondary cloth/cape/pallu sway + lamp/truth-orb hover (Disney overlapping action)
    const pallu = scene.getObjectByName("gold_pallu");
    if (pallu) {
      pallu.rotation.z = 0.14 + Math.sin(t * 1.65 - 0.4) * 0.09 * motionScale;
    }
    const flame = scene.getObjectByName("diya_flame");
    if (flame) {
      const flicker = 1 + Math.sin(t * 9.5) * 0.14 * motionScale;
      flame.scale.set(flicker, 1 + Math.cos(t * 11.2) * 0.18 * motionScale, flicker);
    }
    const orb = scene.getObjectByName("truth_orb");
    if (orb) {
      orb.position.y = -0.22 + Math.sin(t * 2.4) * 0.035 * motionScale;
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.95, 0]} scale={1.12}>
      <primitive object={scene} />
    </group>
  );
}

class WebGLErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function AnimatronicCharacterStage({
  character,
  height = 240,
  compact = false,
}: {
  character: CharacterId;
  height?: number;
  compact?: boolean;
}) {
  const { scenarioState, activeExpression, gazeTarget, reducedMotion, qualityProfile, experienceMode } = useSagaStore();
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      if (!gl) setWebglSupported(false);
    } catch {
      setWebglSupported(false);
    }
  }, []);

  if (!webglSupported || qualityProfile === "accessible" || experienceMode === "professional") {
    return (
      <div
        className="flex flex-col items-center justify-center rounded-xl border border-paleBlue/20 bg-sapphireDeep/70 p-4 text-center"
        style={{ height }}
      >
        <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-full border border-sagaGold/50 bg-royalIndigo/70 font-display text-xl text-sagaGold">
          {character.slice(0, 2).toUpperCase()}
        </div>
        <p className="font-display text-sm uppercase tracking-wider text-sagaWhite">{character.replace("_", " ")}</p>
        <p className="mt-1 text-xs text-iceBlue/80">
          State: {scenarioState} · Mood: {activeExpression}
        </p>
      </div>
    );
  }

  return (
    <div
      className="relative w-full overflow-hidden rounded-xl border border-paleBlue/25 bg-gradient-to-b from-royalIndigo/40 to-midnight/90"
      style={{ height }}
      aria-label={`3D animatronic companion ${character} in state ${scenarioState}`}
    >
      <WebGLErrorBoundary
        fallback={
          <div className="flex h-full items-center justify-center text-xs text-iceBlue">
            3D Stage Fallback Active ({character})
          </div>
        }
      >
        <Canvas
          camera={{ position: [0, 0.35, compact ? 3.1 : 2.85], fov: 40 }}
          dpr={qualityProfile === "ultra" ? [1, 2] : [1, 1.5]}
        >
          <hemisphereLight args={["#C4D3F6", "#111C46", 0.95]} />
          <ambientLight intensity={0.75} color="#C4D3F6" />
          <directionalLight position={[2.5, 4, 3]} intensity={1.8} color="#F5F7FF" />
          <pointLight position={[-2.2, 1.5, 1.5]} intensity={1.35} color="#D5B77C" />
          <pointLight position={[0, -1.5, 2]} intensity={0.95} color="#00D4FF" />
          <Suspense fallback={null}>
            <Float speed={reducedMotion ? 0 : 1.3} rotationIntensity={0.05} floatIntensity={0.12}>
              <ArticulatedGlbRig
                character={character}
                scenarioState={scenarioState}
                expression={activeExpression}
                gaze={gazeTarget}
                reducedMotion={reducedMotion}
              />
            </Float>
            {qualityProfile !== "performance" && !reducedMotion && (
              <Sparkles count={22} scale={3.2} size={1.8} speed={0.35} color="#D5B77C" />
            )}
          </Suspense>
        </Canvas>
      </WebGLErrorBoundary>
      <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between rounded-lg bg-midnight/75 px-2.5 py-1 text-[11px] backdrop-blur-md">
        <span className="font-medium capitalize text-sagaGold">{character.replace("_", " ")}</span>
        <span className="text-iceBlue/85">{scenarioState} · {activeExpression}</span>
      </div>
    </div>
  );
}
