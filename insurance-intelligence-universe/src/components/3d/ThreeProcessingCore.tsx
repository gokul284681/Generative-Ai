import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface ThreeProcessingCoreProps {
  active?: boolean;
  reducedMotion?: boolean;
  height?: number;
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

export const ThreeProcessingCore: React.FC<ThreeProcessingCoreProps> = ({
  active = true,
  reducedMotion = false,
  height = 200,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallback] = useState(() => !hasWebGLSupport());

  useEffect(() => {
    const el = containerRef.current;
    if (!el || reducedMotion || fallback) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;

    try {
      const width = el.clientWidth || 280;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, 0.4, 5.2);

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      el.innerHTML = '';
      el.appendChild(renderer.domElement);

      scene.add(new THREE.AmbientLight(0xffffff, 1.0));
      const p1 = new THREE.PointLight(0x06b6d4, 4, 20);
      p1.position.set(3, 3, 4);
      scene.add(p1);
      const p2 = new THREE.PointLight(0x6d28d9, 3.5, 20);
      p2.position.set(-3, -2, 3);
      scene.add(p2);

      const coreGroup = new THREE.Group();
      scene.add(coreGroup);

      const innerMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.92, 1),
        new THREE.MeshPhysicalMaterial({
          color: 0x2563eb,
          emissive: 0x4f46e5,
          emissiveIntensity: 0.42,
          roughness: 0.15,
          metalness: 0.4,
          wireframe: false,
        }),
      );
      coreGroup.add(innerMesh);

      const wire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.22, 1),
        new THREE.MeshBasicMaterial({
          color: 0x06b6d4,
          wireframe: true,
          transparent: true,
          opacity: 0.42,
        }),
      );
      coreGroup.add(wire);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.75, 0.035, 12, 72),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.45,
          metalness: 0.6,
          roughness: 0.25,
        }),
      );
      ring.rotation.x = 1.15;
      coreGroup.add(ring);

      // Floating data particles
      const particleCount = 48;
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i += 1) {
        const angle = (i / particleCount) * Math.PI * 2;
        const radius = 1.95 + (i % 4) * 0.25;
        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 1] = ((i % 5) - 2) * 0.35;
        positions[i * 3 + 2] = Math.sin(angle) * radius;
      }
      const particlesGeo = new THREE.BufferGeometry();
      particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const particlesMat = new THREE.PointsMaterial({
        color: 0x38bdf8,
        size: 0.08,
        transparent: true,
        opacity: 0.85,
      });
      const particles = new THREE.Points(particlesGeo, particlesMat);
      coreGroup.add(particles);

      const clock = new THREE.Clock();
      const renderLoop = () => {
        const dt = clock.getElapsedTime();
        const mult = active ? 1 : 0.18;
        innerMesh.rotation.y = dt * 0.65 * mult;
        wire.rotation.y = -dt * 0.4 * mult;
        wire.rotation.x = dt * 0.25 * mult;
        ring.rotation.z = dt * 0.5 * mult;
        particles.rotation.y = dt * 0.35 * mult;
        renderer?.render(scene, camera);
        rafId = window.requestAnimationFrame(renderLoop);
      };
      renderLoop();

      const handleResize = () => {
        if (!el || !renderer) return;
        const nextW = el.clientWidth || 280;
        camera.aspect = nextW / height;
        camera.updateProjectionMatrix();
        renderer.setSize(nextW, height);
      };
      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        window.cancelAnimationFrame(rafId);
        particlesGeo.dispose();
        particlesMat.dispose();
        renderer?.dispose();
      };
    } catch {
      return undefined;
    }
  }, [active, reducedMotion, height, fallback]);

  if (reducedMotion || fallback) {
    return (
      <div
        style={{ height }}
        className="w-full flex items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600/15 via-purple-600/15 to-cyan-500/15 border border-cyan-500/25"
      >
        <div className="text-center">
          <div className="mx-auto mb-2 h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white font-display font-bold shadow-lg">
            AI
          </div>
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            AI Processing Core ({active ? 'Active' : 'Paused'})
          </p>
        </div>
      </div>
    );
  }

  return <div ref={containerRef} style={{ height }} className="w-full overflow-hidden rounded-2xl" />;
};
