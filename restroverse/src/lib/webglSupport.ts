import type { DeviceFormFactor, QualityTier, RuntimeCapabilities } from "@/types/restroverse";

export function detectWebGL(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

export function detectRuntimeCapabilities(width: number): RuntimeCapabilities {
  const webglSupported = detectWebGL();
  let device: DeviceFormFactor = "desktop";
  if (width < 768) {
    device = "mobile";
  } else if (width < 1100) {
    device = "tablet";
  }

  let qualityTier: QualityTier = "high";
  if (device === "mobile") {
    qualityTier = "low";
  } else if (device === "tablet") {
    qualityTier = "medium";
  } else if (typeof navigator !== "undefined" && (navigator.hardwareConcurrency || 8) <= 4) {
    qualityTier = "medium";
  }

  const dpr: [number, number] =
    qualityTier === "high" ? [1, 2] : qualityTier === "medium" ? [1, 1.5] : [1, 1.35];

  return { webglSupported, qualityTier, device, dpr };
}
