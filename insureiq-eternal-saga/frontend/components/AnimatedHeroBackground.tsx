"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { useSagaStore } from "@/stores/useSagaStore";

interface AnimatedHeroBackgroundProps {
  imageSrc: string;
  videoSrc?: string;
  overlayGradient?: string;
  children: React.ReactNode;
}

/**
 * Antigravity AnimatedHeroBackground:
 * - Plays looping MP4/WebM if provided
 * - Falls back to Ken Burns + spring mouse-parallax on 4K static art
 * - Automatically disables parallax & motion in Reduced Motion or Professional Mode
 */
export const AnimatedHeroBackground: React.FC<AnimatedHeroBackgroundProps> = ({
  imageSrc,
  videoSrc,
  overlayGradient = "linear-gradient(90deg, rgba(6,11,25,0.28) 0%, rgba(6,11,25,0.78) 65%, rgba(6,11,25,0.94) 100%)",
  children,
}) => {
  const { reducedMotion, experienceMode, theme } = useSagaStore();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const disableFx = reducedMotion || experienceMode === "professional" || theme === "light";

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disableFx) return;
    const x = (e.clientX / window.innerWidth - 0.5) * -18;
    const y = (e.clientY / window.innerHeight - 0.5) * -12;
    setOffset({ x, y });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative min-h-screen w-full overflow-hidden bg-midnight"
    >
      {!disableFx && (
        <motion.div
          animate={{ x: offset.x, y: offset.y }}
          transition={{ type: "spring", stiffness: 45, damping: 20 }}
          className="pointer-events-none absolute inset-0 z-0 -m-4"
        >
          {videoSrc ? (
            <video
              autoPlay
              loop
              muted
              playsInline
              poster={imageSrc}
              className="h-full w-full object-cover"
            >
              <source src={videoSrc} type="video/mp4" />
            </video>
          ) : (
            <img
              src={imageSrc}
              alt="INSUREIQ Realm Backdrop"
              className="bg-animated-hero h-full w-full object-cover"
            />
          )}
        </motion.div>
      )}

      {!disableFx && (
        <div
          className="pointer-events-none absolute inset-0 z-0"
          style={{ background: overlayGradient }}
        />
      )}

      <div className="relative z-10 min-h-screen w-full">{children}</div>
    </div>
  );
};
