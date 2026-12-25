"use client";

import React, { useEffect, useState } from "react";

interface DishMediaProps {
  src: string;
  video?: string;
  alt: string;
  className?: string;
}

/**
 * Renders an authentic short animated looping video for each dish (`video`),
 * falling back cleanly to the high-resolution still dish photograph (`src`)
 * if reduced motion is preferred or if a video fails to load.
 */
export function DishMedia({ src, video, alt, className = "" }: DishMediaProps) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  if (!video || reducedMotion || videoFailed) {
    return <img src={src} alt={alt} className={className} />;
  }

  return (
    <video
      src={video}
      poster={src}
      aria-label={alt}
      autoPlay
      loop
      muted
      playsInline
      preload="metadata"
      onError={() => setVideoFailed(true)}
      className={className}
    />
  );
}
