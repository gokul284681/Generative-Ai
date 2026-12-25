"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import type { ChefAnimationState } from "@/types/restroverse";

interface ChefBrunoModelProps {
  animationState: ChefAnimationState;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  isCtaHovered: boolean;
  reducedMotion: boolean;
  onChefClick?: () => void;
}

export function ChefBrunoModel({
  animationState,
  position,
  rotation = [0, -0.32, 0],
  scale = 1,
  pointerRef,
  isCtaHovered,
  reducedMotion,
  onChefClick,
}: ChefBrunoModelProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF("/models/chef-bruno.glb");
  const { actions } = useAnimations(animations, groupRef);

  const activeActionRef = useRef<string | null>(null);
  const lookSmoothRef = useRef({ x: 0, y: 0 });
  const blinkTimerRef = useRef({ nextBlink: 2.4, progress: -1 });
  const smileBoostRef = useRef(0);

  // Locate key bones & head morph mesh once
  const rigRefs = useMemo<{
    headBone: THREE.Object3D | null;
    eyeLBone: THREE.Object3D | null;
    eyeRBone: THREE.Object3D | null;
    headMesh: THREE.Mesh | null;
  }>(() => {
    let headBone: THREE.Object3D | null = null;
    let eyeLBone: THREE.Object3D | null = null;
    let eyeRBone: THREE.Object3D | null = null;
    let headMesh: THREE.Mesh | null = null;

    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.name.includes("Head") && mesh.morphTargetInfluences) {
          headMesh = mesh;
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (m && "envMapIntensity" in m) {
            (m as THREE.MeshStandardMaterial).envMapIntensity = 0.85;
          }
        });
      }
      if (obj.name === "Head") headBone = obj;
      if (obj.name === "Eye_L") eyeLBone = obj;
      if (obj.name === "Eye_R") eyeRBone = obj;
    });

    return { headBone, eyeLBone, eyeRBone, headMesh };
  }, [scene]);

  // Smooth animation state cross-fading across all 10 clips
  useEffect(() => {
    const nextAction = actions[animationState] || actions["IdleBreathing"];
    if (!nextAction) return;

    const prevName = activeActionRef.current;
    if (prevName && actions[prevName] && prevName !== animationState) {
      actions[prevName]!.fadeOut(0.32);
    }

    const oneShots: ChefAnimationState[] = [
      "WelcomingGesture",
      "ExcitedReaction",
      "TransitionGesture",
      "Blinking",
      "VanakkamGreeting",
    ];
    if (oneShots.includes(animationState)) {
      nextAction.setLoop(THREE.LoopOnce, 1);
      nextAction.clampWhenFinished = true;
    } else {
      nextAction.setLoop(THREE.LoopRepeat, Infinity);
    }

    nextAction.reset().fadeIn(0.32).play();
    if (reducedMotion) {
      nextAction.timeScale = 0.35;
    } else {
      nextAction.timeScale = 1.0;
    }
    activeActionRef.current = animationState;
  }, [actions, animationState, reducedMotion]);

  // Scratch quaternions to avoid GC pressure inside useFrame
  const qHeadScratch = useMemo(() => new THREE.Quaternion(), []);
  const qEyeScratch = useMemo(() => new THREE.Quaternion(), []);
  const eulerScratch = useMemo(() => new THREE.Euler(0, 0, 0, "YXZ"), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // 1. Smooth mouse eye & head tracking layered on top of active skeletal clip
    if (!reducedMotion) {
      const targetX = THREE.MathUtils.clamp(pointerRef.current.x, -1, 1);
      const targetY = THREE.MathUtils.clamp(pointerRef.current.y, -1, 1);
      lookSmoothRef.current.x = THREE.MathUtils.damp(lookSmoothRef.current.x, targetX, 5.5, dt);
      lookSmoothRef.current.y = THREE.MathUtils.damp(lookSmoothRef.current.y, targetY, 5.5, dt);

      const yaw = lookSmoothRef.current.x * 0.22;
      const pitch = -lookSmoothRef.current.y * 0.14;

      if (rigRefs.headBone) {
        eulerScratch.set(pitch * 0.75, yaw * 0.75, 0, "YXZ");
        qHeadScratch.setFromEuler(eulerScratch);
        rigRefs.headBone.quaternion.multiply(qHeadScratch);
      }

      eulerScratch.set(pitch * 0.55, yaw * 0.55, 0, "YXZ");
      qEyeScratch.setFromEuler(eulerScratch);
      if (rigRefs.eyeLBone) rigRefs.eyeLBone.quaternion.multiply(qEyeScratch);
      if (rigRefs.eyeRBone) rigRefs.eyeRBone.quaternion.multiply(qEyeScratch);
    }

    // 2. Natural procedural blinking + warm CTA hover smile morph layering
    const headMesh = rigRefs.headMesh;
    if (headMesh && headMesh.morphTargetInfluences) {
      const influences = headMesh.morphTargetInfluences;
      // Hover smile boost [0: smile, 1: blink, 2: browRaise, 3: mouthOpen, 4: cheekSquint]
      const targetSmile = isCtaHovered ? 0.35 : 0.0;
      smileBoostRef.current = THREE.MathUtils.damp(smileBoostRef.current, targetSmile, 6.0, dt);
      influences[0] = THREE.MathUtils.clamp((influences[0] ?? 0) + smileBoostRef.current, 0, 1);
      influences[4] = THREE.MathUtils.clamp((influences[4] ?? 0) + smileBoostRef.current * 0.7, 0, 1);

      // Periodic micro-blink
      if (!reducedMotion) {
        blinkTimerRef.current.nextBlink -= dt;
        if (blinkTimerRef.current.nextBlink <= 0 && blinkTimerRef.current.progress < 0) {
          blinkTimerRef.current.progress = 0;
        }
        if (blinkTimerRef.current.progress >= 0) {
          blinkTimerRef.current.progress += dt / 0.22;
          const p = blinkTimerRef.current.progress;
          const blinkVal = p < 0.5 ? p * 2 : Math.max(0, (1 - p) * 2);
          influences[1] = Math.max(influences[1] ?? 0, blinkVal);
          if (p >= 1) {
            blinkTimerRef.current.progress = -1;
            blinkTimerRef.current.nextBlink = 2.8 + Math.random() * 2.5;
          }
        }
      }
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        onChefClick?.();
      }}
      onPointerOver={() => {
        if (typeof document !== "undefined") document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        if (typeof document !== "undefined") document.body.style.cursor = "auto";
      }}
    >
      <primitive object={scene} />
    </group>
  );
}

useGLTF.preload("/models/chef-bruno.glb");
