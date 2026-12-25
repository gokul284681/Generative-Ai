import React from 'react';
import { motion } from 'framer-motion';
import { CloudUpload, FileCheck2, FileText, Sparkles } from 'lucide-react';

interface ThreeUploadCloudProps {
  stackCount: number;
  uploading?: boolean;
  reducedMotion?: boolean;
}

export const ThreeUploadCloud: React.FC<ThreeUploadCloudProps> = ({
  stackCount,
  uploading = false,
  reducedMotion = false,
}) => {
  const visibleLayers = Math.min(5, Math.max(2, stackCount));

  return (
    <div className="relative flex flex-col items-center justify-center py-4 select-none perspective-3d">
      {/* 3D Floating Cloud */}
      <motion.div
        animate={
          reducedMotion
            ? {}
            : {
                y: uploading ? [-4, 4, -4] : [0, -6, 0],
              }
        }
        transition={{ duration: uploading ? 1.4 : 3.8, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-10 flex items-center justify-center w-32 h-24 rounded-3xl bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 shadow-[0_22px_40px_-12px_rgba(37,99,235,0.5)] border border-white/30"
      >
        <div className="absolute -top-3 -left-3 w-12 h-12 rounded-full bg-cyan-400/35 blur-md" />
        <div className="absolute -bottom-3 -right-3 w-14 h-14 rounded-full bg-purple-400/35 blur-md" />
        <CloudUpload className="w-11 h-11 text-white drop-shadow" />
        <span className="absolute -top-2 -right-2 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white shadow">
          <Sparkles className="w-3 h-3" /> AI Scan
        </span>
      </motion.div>

      {/* Energy Beam */}
      <div className="w-1 h-6 bg-gradient-to-b from-cyan-400 to-transparent rounded-full opacity-75" />

      {/* Isometric Animated 3D Document Stack */}
      <div className="relative w-44 h-24 flex items-center justify-center">
        {Array.from({ length: visibleLayers }).map((_, idx) => {
          const offset = idx * 6;
          const isTop = idx === visibleLayers - 1;
          return (
            <motion.div
              key={idx}
              initial={reducedMotion ? false : { opacity: 0, y: -16, scale: 0.94 }}
              animate={{ opacity: 1, y: -offset, scale: 1 - (visibleLayers - 1 - idx) * 0.03 }}
              transition={{ duration: 0.25, delay: idx * 0.04 }}
              style={{
                zIndex: idx + 1,
                transform: `rotateX(22deg) rotateZ(-4deg)`,
              }}
              className={`absolute w-36 h-14 rounded-xl border px-3 py-2 flex items-center justify-between shadow-md ${
                isTop
                  ? 'bg-white dark:bg-slate-800 border-blue-400/50 text-[var(--text-primary)]'
                  : 'bg-slate-100/90 dark:bg-slate-800/80 border-slate-300/60 dark:border-slate-700 text-[var(--text-muted)]'
              }`}
            >
              <div className="flex items-center gap-2">
                {isTop ? (
                  <FileCheck2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <FileText className="w-4 h-4 text-blue-500" />
                )}
                <span className="text-[11px] font-semibold truncate max-w-[82px]">
                  {isTop ? `${stackCount} Docs Ready` : `Layer #${idx + 1}`}
                </span>
              </div>
              <span className="text-[10px] font-mono-code text-cyan-600 dark:text-cyan-400">PDF</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
