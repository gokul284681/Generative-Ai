"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import type { QualityTier } from "@/types/restroverse";

interface GrandRestroverseWorldProps {
  doorsOpen: boolean;
  isCtaHovered: boolean;
  lightsProgress: number;
  qualityTier: QualityTier;
  reducedMotion: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, "rgba(255, 252, 244, 0.95)");
  grad.addColorStop(0.4, "rgba(255, 240, 214, 0.35)");
  grad.addColorStop(1, "rgba(255, 240, 214, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function MorningCourtyardSky() {
  const skyMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color("#6e9fd1") },
        uMidColor: { value: new THREE.Color("#c5dceb") },
        uHorizonColor: { value: new THREE.Color("#efe6d8") },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, -0.2, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.04, 0.24, h));
          col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  return (
    <mesh material={skyMat}>
      <sphereGeometry args={[75, 24, 16]} />
    </mesh>
  );
}

function SunlitDustMotes({
  qualityTier,
  reducedMotion,
}: {
  qualityTier: QualityTier;
  reducedMotion: boolean;
}) {
  const dustCount = qualityTier === "high" ? 65 : qualityTier === "medium" ? 40 : 22;
  const softTex = useMemo(() => createSoftParticleTexture(), []);
  const dustRef = useRef<THREE.Points>(null);

  const dustData = useMemo(() => {
    const pos = new Float32Array(dustCount * 3);
    const seed = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 1] = 0.6 + Math.random() * 4.2;
      pos[i * 3 + 2] = -9 + Math.random() * 14;
      seed[i * 3] = Math.random() * Math.PI * 2;
      seed[i * 3 + 1] = 0.15 + Math.random() * 0.25;
      seed[i * 3 + 2] = Math.random();
    }
    return { pos, seed };
  }, [dustCount]);

  useFrame((state) => {
    if (reducedMotion || !dustRef.current) return;
    const t = state.clock.elapsedTime;
    const attr = dustRef.current.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < dustCount; i++) {
      const phase = dustData.seed[i * 3];
      const speed = dustData.seed[i * 3 + 1];
      arr[i * 3] += Math.sin(t * speed + phase) * 0.0012;
      arr[i * 3 + 1] += Math.cos(t * speed * 0.8 + phase) * 0.0010;
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={dustRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[dustData.pos, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={softTex}
        color="#fff6e0"
        size={0.08}
        transparent
        opacity={0.35}
        depthWrite={false}
      />
    </points>
  );
}

export function GrandRestroverseWorld({
  doorsOpen,
  isCtaHovered,
  lightsProgress,
  qualityTier,
  reducedMotion,
}: GrandRestroverseWorldProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF("/models/grand-restroverse.glb");
  const { actions } = useAnimations(animations, groupRef);

  const lampLRef = useRef<THREE.PointLight>(null);
  const lampRRef = useRef<THREE.PointLight>(null);
  const courtyardLampLRef = useRef<THREE.PointLight>(null);
  const courtyardLampRRef = useRef<THREE.PointLight>(null);

  const doorNodes = useMemo<{
    left: THREE.Object3D | null;
    right: THREE.Object3D | null;
  }>(() => {
    let left: THREE.Object3D | null = null;
    let right: THREE.Object3D | null = null;
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const isTransparent = mats.some((m) => m && m.transparent);
        mesh.castShadow = !isTransparent;
        mesh.receiveShadow = true;
      }
      if (obj.name === "EntranceDoor_L") left = obj;
      if (obj.name === "EntranceDoor_R") right = obj;
    });
    return { left, right };
  }, [scene]);

  useEffect(() => {
    const breeze = actions["FoliageBreeze"];
    if (!breeze) return;
    if (reducedMotion) {
      breeze.stop();
    } else {
      breeze.setLoop(THREE.LoopRepeat, Infinity);
      breeze.play();
    }
  }, [actions, reducedMotion]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // Carved Burma teak double doors open smoothly inward
    const targetAngle = doorsOpen ? 1.52 : 0.0;
    if (doorNodes.left) {
      doorNodes.left.rotation.y = THREE.MathUtils.damp(doorNodes.left.rotation.y, targetAngle, 3.4, dt);
    }
    if (doorNodes.right) {
      doorNodes.right.rotation.y = THREE.MathUtils.damp(doorNodes.right.rotation.y, -targetAngle, 3.4, dt);
    }

    // Restrained natural brass lamp flicker (never garish or over-bloomed)
    const flickerA = reducedMotion ? 1.0 : 1.0 + Math.sin(t * 6.0) * 0.05;
    const flickerB = reducedMotion ? 1.0 : 1.0 + Math.cos(t * 5.4) * 0.05;
    const hoverScale = isCtaHovered ? 1.2 : 1.0;

    if (lampLRef.current) lampLRef.current.intensity = 3.2 * lightsProgress * flickerA * hoverScale;
    if (lampRRef.current) lampRRef.current.intensity = 3.2 * lightsProgress * flickerB * hoverScale;
    if (courtyardLampLRef.current) courtyardLampLRef.current.intensity = 2.8 * lightsProgress * flickerA;
    if (courtyardLampRRef.current) courtyardLampRRef.current.intensity = 2.8 * lightsProgress * flickerB;
  });

  const shadowMapSize = qualityTier === "high" ? 2048 : qualityTier === "medium" ? 1024 : 512;

  return (
    <>
      <color attach="background" args={["#dce6f0"]} />
      <fog attach="fog" args={["#e5ded4", 26, 72]} />

      <MorningCourtyardSky />

      {/* Natural Morning Sky & Warm Limestone/Teak Bounce Fill */}
      <hemisphereLight args={["#d5e6f8", "#8f7a64", 1.15]} />

      {/* Primary Morning Sun Casting Crisp Burma Teak Pillar Shadows */}
      <directionalLight
        position={[8.5, 16.5, 9.5]}
        intensity={2.45 * Math.max(0.7, lightsProgress)}
        color="#fff4de"
        castShadow
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-near={1}
        shadow-camera-far={44}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={11}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0004}
      />

      {/* Open-Sky Morning Sunlight Pouring Straight Into the Mutram Courtyard */}
      <directionalLight position={[-3.0, 15.0, -5.6]} intensity={1.55} color="#fff2d6" />

      {/* Airy Natural Courtyard & Dining Hall Daylight Bounce */}
      <pointLight position={[0, 3.6, -1.4]} intensity={5.0} distance={10} decay={1.6} color="#fff5e4" />
      <pointLight position={[0, 4.5, -5.6]} intensity={10.0} distance={15} decay={1.5} color="#fff5e4" />
      <pointLight position={[0, 3.6, -10.8]} intensity={6.5} distance={12} decay={1.6} color="#fff1da" />
      <pointLight position={[0, 4.2, -15.8]} intensity={10.0} distance={14} decay={1.5} color="#fff6e6" />

      {/* Subtle Warm Brass Oil Lamp Glows */}
      <pointLight ref={lampLRef} position={[-2.55, 1.25, 3.05]} intensity={3.2} distance={5} decay={2} color="#ffc773" />
      <pointLight ref={lampRRef} position={[2.55, 1.25, 3.05]} intensity={3.2} distance={5} decay={2} color="#ffc773" />
      <pointLight ref={courtyardLampLRef} position={[-3.0, 1.35, -2.8]} intensity={2.8} distance={5} decay={2} color="#ffc773" />
      <pointLight ref={courtyardLampRRef} position={[3.0, 1.35, -2.8]} intensity={2.8} distance={5} decay={2} color="#ffc773" />

      <group ref={groupRef}>
        <primitive object={scene} />
      </group>

      <SunlitDustMotes qualityTier={qualityTier} reducedMotion={reducedMotion} />
    </>
  );
}

useGLTF.preload("/models/grand-restroverse.glb");
