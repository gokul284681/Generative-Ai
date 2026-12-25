import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface ThreeAICompanionProps {
  size?: number;
  mood?: 'calm' | 'analyzing' | 'celebrating';
  reducedMotion?: boolean;
  label?: string;
}

function hasWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export const ThreeAICompanion: React.FC<ThreeAICompanionProps> = ({
  size = 116,
  mood = 'calm',
  reducedMotion = false,
  label = 'Aria AI Companion',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed] = useState(() => !hasWebGLSupport());

  useEffect(() => {
    const container = mountRef.current;
    if (!container || reducedMotion || webglFailed) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      camera.position.z = 4.2;

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(size, size);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const ambient = new THREE.AmbientLight(0xffffff, 1.15);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0x60a5fa, 2.2);
      keyLight.position.set(3, 4, 4);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xa78bfa, 1.8);
      rimLight.position.set(-4, -2, 2);
      scene.add(rimLight);

      const group = new THREE.Group();
      scene.add(group);

      const coreColor =
        mood === 'celebrating' ? 0x10b981 : mood === 'analyzing' ? 0x06b6d4 : 0x6d28d9;

      const coreGeo = new THREE.IcosahedronGeometry(0.95, 1);
      const coreMat = new THREE.MeshPhysicalMaterial({
        color: coreColor,
        emissive: mood === 'celebrating' ? 0x065f46 : 0x2563eb,
        emissiveIntensity: 0.35,
        roughness: 0.18,
        metalness: 0.25,
        clearcoat: 0.9,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      group.add(core);

      const ringGeo = new THREE.TorusGeometry(1.38, 0.06, 16, 64);
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: 0x0891b2,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.65,
      });
      const ring1 = new THREE.Mesh(ringGeo, ringMat);
      ring1.rotation.x = Math.PI / 3;
      group.add(ring1);

      const ring2Mat = new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.55,
      });
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.035, 12, 64), ring2Mat);
      ring2.rotation.y = Math.PI / 3;
      group.add(ring2);

      // Orbiting data node
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0x34d399 }),
      );
      group.add(orb);

      const clock = new THREE.Clock();
      const speed = mood === 'analyzing' ? 1.8 : mood === 'celebrating' ? 2.1 : 0.9;

      const animate = () => {
        const t = clock.getElapsedTime();
        core.rotation.y = t * 0.55 * speed;
        core.rotation.x = Math.sin(t * 0.6) * 0.2;
        ring1.rotation.z = t * 0.7 * speed;
        ring2.rotation.x = t * 0.5 * speed;
        orb.position.set(
          Math.cos(t * 1.4 * speed) * 1.45,
          Math.sin(t * 1.4 * speed) * 0.65,
          Math.sin(t * 1.4 * speed) * 1.15,
        );
        group.position.y = Math.sin(t * 1.6) * 0.08;
        renderer?.render(scene, camera);
        rafId = window.requestAnimationFrame(animate);
      };

      animate();

      return () => {
        window.cancelAnimationFrame(rafId);
        coreGeo.dispose();
        coreMat.dispose();
        ringGeo.dispose();
        ringMat.dispose();
        ring2Mat.dispose();
        renderer?.dispose();
      };
    } catch {
      return undefined;
    }
  }, [size, mood, reducedMotion, webglFailed]);

  if (reducedMotion || webglFailed) {
    return (
      <div
        role="img"
        aria-label={label}
        style={{ width: size, height: size }}
        className="relative flex items-center justify-center rounded-full bg-gradient-to-br from-blue-600/20 via-purple-600/20 to-cyan-500/20 border border-blue-400/30 shadow-inner"
      >
        <svg viewBox="0 0 100 100" className="w-4/5 h-4/5" aria-hidden="true">
          <defs>
            <linearGradient id="ariaFallback" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="55%" stopColor="#6D28D9" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
          <ellipse cx="50" cy="50" rx="38" ry="18" fill="none" stroke="#06B6D4" strokeWidth="2.5" transform="rotate(-22 50 50)" />
          <polygon points="50,18 76,34 76,66 50,82 24,66 24,34" fill="url(#ariaFallback)" />
          <circle cx="43" cy="48" r="3.5" fill="#fff" />
          <circle cx="57" cy="48" r="3.5" fill="#fff" />
          <path d="M42 58 Q50 64 58 58" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      role="img"
      aria-label={label}
      style={{ width: size, height: size }}
      className="relative shrink-0 select-none"
    />
  );
};
