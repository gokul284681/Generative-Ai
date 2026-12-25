"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import type { AppPhase, DeviceFormFactor, MansionZoneId, ScenePhase } from "@/types/restroverse";

interface CinematicCameraRigProps {
  appPhase: AppPhase;
  scenePhase: ScenePhase;
  activeZone: MansionZoneId;
  device: DeviceFormFactor;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
  isCtaHovered: boolean;
}

const ZONE_CAMERAS: Record<MansionZoneId, { pos: [number, number, number]; look: [number, number, number] }> = {
  facade: { pos: [-1.35, 2.15, 10.4], look: [0.35, 2.18, 0.9] },
  thinnai: { pos: [-2.6, 1.85, 5.4], look: [0.6, 1.45, 1.5] },
  entrance_hall: { pos: [-0.4, 1.85, 0.9], look: [-0.6, 1.55, -2.5] },
  mutram: { pos: [-1.25, 2.10, -2.0], look: [0.15, 1.35, -5.8] },
  corridor: { pos: [-4.9, 1.95, -2.3], look: [-5.1, 1.45, -7.8] },
  dining_hall: { pos: [-0.8, 2.55, -6.4], look: [0.2, 1.15, -11.2] },
  takeaway_counter: { pos: [1.85, 1.85, 1.25], look: [4.35, 1.38, -1.45] },
};

export function CinematicCameraRig({
  appPhase,
  scenePhase,
  activeZone,
  device,
  pointerRef,
  reducedMotion,
  isCtaHovered,
}: CinematicCameraRigProps) {
  const { camera } = useThree();
  const currentLookAt = useRef(new THREE.Vector3(0.2, 2.3, 0.8));
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const isMobile = device === "mobile";
    const isTablet = device === "tablet";

    if (appPhase === "entry") {
      if (scenePhase === "loading" || scenePhase === "establishing") {
        targetPos.set(isMobile ? -1.6 : -2.4, isMobile ? 3.2 : 3.25, isMobile ? 15.2 : 14.4);
        targetLook.set(0.2, isMobile ? 2.2 : 2.4, 0.5);
      } else if (scenePhase === "tileReveal") {
        targetPos.set(isMobile ? 0.25 : -0.35, isMobile ? 1.95 : 1.85, isMobile ? 11.4 : 9.8);
        targetLook.set(0.0, isMobile ? 1.15 : 1.25, 1.5);
      } else if (scenePhase === "chefIntro") {
        targetPos.set(isMobile ? 0.35 : 0.15, 2.05, isMobile ? 11.4 : 9.4);
        targetLook.set(isMobile ? 0.55 : 0.68, isMobile ? 1.35 : 1.95, 1.3);
      } else if (scenePhase === "interactive") {
        const hoverZoom = isCtaHovered && !reducedMotion ? -0.45 : 0.0;
        if (isMobile) {
          targetPos.set(0.2, 2.18, 12.6 + hoverZoom);
          targetLook.set(0.3, 0.92, 1.2);
        } else if (isTablet) {
          targetPos.set(-0.85, 2.1, 11.0 + hoverZoom);
          targetLook.set(0.35, 2.05, 0.8);
        } else {
          targetPos.set(-1.35, 2.15, 10.4 + hoverZoom);
          targetLook.set(0.38, 2.18, 0.9);
        }
      } else if (scenePhase === "entering") {
        targetPos.set(0.0, 1.85, 1.35);
        targetLook.set(0.0, 1.75, -5.2);
      } else {
        targetPos.set(-1.05, 2.05, -2.05);
        targetLook.set(0.25, 1.45, -5.8);
      }
    } else if (appPhase === "mansion") {
      const zc = ZONE_CAMERAS[activeZone];
      targetPos.set(...zc.pos);
      targetLook.set(...zc.look);
    } else if (appPhase === "dine-in") {
      // Phase 3: Elevated Chettinad dining hall overview showing both courtyard & indoor tables
      targetPos.set(isMobile ? 0.0 : -0.7, isMobile ? 4.4 : 3.7, -3.3);
      targetLook.set(0.0, 0.75, -9.8);
    } else if (appPhase === "takeaway") {
      // Phase 4A: Heritage Takeaway Counter view
      targetPos.set(isMobile ? 2.4 : 1.85, 1.9, 1.4);
      targetLook.set(4.35, 1.35, -1.45);
    } else {
      // Phase 4B (delivery) & Phase 5 (menu): calm open Mutram backdrop
      targetPos.set(-1.25, 2.15, -2.1);
      targetLook.set(0.25, 1.4, -6.2);
    }

    if (!reducedMotion && !isMobile && appPhase !== "dine-in") {
      targetPos.x += pointerRef.current.x * 0.22;
      targetPos.y += pointerRef.current.y * 0.08;
    }

    const dampSpeed = scenePhase === "entering" ? 2.1 : 3.0;

    if (reducedMotion) {
      camera.position.lerp(targetPos, 0.25);
      currentLookAt.current.lerp(targetLook, 0.25);
    } else {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos.x, dampSpeed, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos.y, dampSpeed, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos.z, dampSpeed, dt);

      currentLookAt.current.x = THREE.MathUtils.damp(currentLookAt.current.x, targetLook.x, dampSpeed + 0.5, dt);
      currentLookAt.current.y = THREE.MathUtils.damp(currentLookAt.current.y, targetLook.y, dampSpeed + 0.5, dt);
      currentLookAt.current.z = THREE.MathUtils.damp(currentLookAt.current.z, targetLook.z, dampSpeed + 0.5, dt);
    }

    camera.lookAt(currentLookAt.current);
  });

  return null;
}
