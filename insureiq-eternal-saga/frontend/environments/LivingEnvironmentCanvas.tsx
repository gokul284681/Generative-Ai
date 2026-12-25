"use client";

import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles, Stars, useGLTF } from "@react-three/drei";
import gsap from "gsap";
import * as THREE from "three";
import { useSagaStore } from "@/stores/useSagaStore";

function CinematicCameraController({ environmentId, reducedMotion }: { environmentId: string; reducedMotion: boolean }) {
  const { camera } = useThree();
  const { gazeTarget } = useSagaStore();

  useEffect(() => {
    if (reducedMotion) return;
    camera.position.set(0, 1.4, 8.2);
    gsap.to(camera.position, {
      x: 0,
      y: 0.85,
      z: 6.4,
      duration: 1.4,
      ease: "power2.out",
    });
  }, [environmentId, camera, reducedMotion]);

  useFrame(() => {
    if (reducedMotion) return;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, gazeTarget.x * 0.28, 0.03);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.85 - gazeTarget.y * 0.14, 0.03);
    camera.lookAt(0, 0, -4);
  });

  return null;
}

function EnvironmentGlbProp({ environmentId, reducedMotion }: { environmentId: string; reducedMotion: boolean }) {
  const propUrl = useMemo(() => {
    if (environmentId.includes("cosmic") || environmentId.includes("gateway") || environmentId.includes("chamber")) {
      return "/assets/exports/environments/sanctuary_diorama_hall.glb";
    }
    if (environmentId.includes("ram_setu") || environmentId.includes("workflow")) {
      return "/assets/exports/environments/ram_setu_arch.glb";
    }
    if (environmentId.includes("observatory") || environmentId.includes("library")) {
      return "/assets/exports/environments/celestial_astrolabe.glb";
    }
    return "/assets/exports/environments/ayodhya_mandapa.glb";
  }, [environmentId]);

  const gltf = useGLTF(propUrl);
  const scene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!groupRef.current || reducedMotion) return;
    groupRef.current.rotation.y += delta * 0.06;
  });

  return (
    <group ref={groupRef} position={[0, -2.1, -6.2]} scale={1.35}>
      <primitive object={scene} />
    </group>
  );
}

function ArchitecturalRings({ environmentId, reducedMotion }: { environmentId: string; reducedMotion: boolean }) {
  const outerRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const pillarsRef = useRef<THREE.Group>(null);

  const accentHex = useMemo(() => {
    if (environmentId.includes("lanka") || environmentId.includes("exception")) return "#EF4444";
    if (environmentId.includes("forest") || environmentId.includes("lakshmana")) return "#6286D6";
    if (environmentId.includes("library") || environmentId.includes("akashic")) return "#D5B77C";
    return "#3656A8";
  }, [environmentId]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (outerRef.current) {
      outerRef.current.rotation.z += delta * 0.08;
      outerRef.current.rotation.x = Math.PI / 2.6 + Math.sin(t * 0.25) * 0.06;
    }
    if (innerRef.current) {
      innerRef.current.rotation.y -= delta * 0.14;
    }
    if (pillarsRef.current) {
      pillarsRef.current.rotation.y += delta * 0.025;
    }
  });

  return (
    <group position={[0, -0.5, -5]}>
      <mesh ref={outerRef}>
        <torusGeometry args={[4.4, 0.04, 12, 72]} />
        <meshStandardMaterial color="#D5B77C" metalness={0.85} roughness={0.25} emissive="#4a3812" />
      </mesh>
      <mesh ref={innerRef}>
        <torusGeometry args={[3.1, 0.035, 12, 64]} />
        <meshStandardMaterial color={accentHex} metalness={0.6} roughness={0.3} emissive={accentHex} emissiveIntensity={0.4} />
      </mesh>
      <group ref={pillarsRef}>
        {Array.from({ length: 8 }).map((_, idx) => {
          const ang = (idx / 8) * Math.PI * 2;
          return (
            <mesh key={idx} position={[Math.cos(ang) * 6.2, -1.2, Math.sin(ang) * 6.2]}>
              <cylinderGeometry args={[0.16, 0.22, 4.4, 8]} />
              <meshStandardMaterial color="#1E3273" metalness={0.35} roughness={0.55} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

export function LivingEnvironmentCanvas({ environmentId }: { environmentId: string }) {
  const { experienceMode, qualityProfile, reducedMotion, theme } = useSagaStore();

  if (theme === "light" || experienceMode === "professional" || qualityProfile === "accessible") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            theme === "light"
              ? "radial-gradient(circle at 20% 10%, rgba(98,134,214,0.14), transparent 45%), #F5F7FF"
              : "radial-gradient(circle at 20% 10%, rgba(54,86,168,0.22), transparent 50%), #080D25",
        }}
      />
    );
  }

  const particleCount = qualityProfile === "ultra" ? 65 : qualityProfile === "high" ? 40 : 18;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 opacity-80">
      <Canvas camera={{ position: [0, 0.85, 6.4], fov: 50 }} dpr={qualityProfile === "ultra" ? [1, 1.5] : 1}>
        <fog attach="fog" args={["#080D25", 5, 24]} />
        <ambientLight intensity={0.48} color="#91ACEB" />
        <directionalLight position={[5, 8, 4]} intensity={1.15} color="#C4D3F6" />
        <CinematicCameraController environmentId={environmentId} reducedMotion={reducedMotion} />
        <Stars radius={45} depth={30} count={qualityProfile === "performance" ? 400 : 1200} factor={2.8} fade speed={reducedMotion ? 0 : 0.4} />
        <ArchitecturalRings environmentId={environmentId} reducedMotion={reducedMotion} />
        <Suspense fallback={null}>
          <EnvironmentGlbProp environmentId={environmentId} reducedMotion={reducedMotion} />
        </Suspense>
        {!reducedMotion && <Sparkles count={particleCount} scale={12} size={1.6} speed={0.22} color="#D5B77C" />}
      </Canvas>
    </div>
  );
}
