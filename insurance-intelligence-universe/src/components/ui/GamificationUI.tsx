import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Handshake,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { BadgeItem } from '../../types/iiu';
import { useUniverse } from '../../context/UniverseContext';

export const ProgressRing3D: React.FC<{
  value: number;
  size?: number;
  strokeWidth?: number;
  label: string;
  sublabel?: string;
  color?: 'blue' | 'purple' | 'mint' | 'cyan';
}> = ({ value, size = 96, strokeWidth = 9, label, sublabel, color = 'blue' }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;

  const gradId = `ring-${color}-${label.replace(/[^a-zA-Z0-9]/g, '')}`;
  const stops =
    color === 'mint'
      ? ['#10B981', '#06B6D4']
      : color === 'purple'
        ? ['#6D28D9', '#2563EB']
        : color === 'cyan'
          ? ['#06B6D4', '#3B82F6']
          : ['#2563EB', '#6D28D9'];

  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <div
        className="relative flex items-center justify-center rounded-full shadow-[inset_0_2px_6px_rgba(11,19,43,0.12)]"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={stops[0]} />
              <stop offset="100%" stopColor={stops[1]} />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 500ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-base font-display font-bold text-[var(--text-primary)]">{clamped}%</span>
        </div>
      </div>
      <div className="text-center">
        <div className="text-xs font-semibold text-[var(--text-primary)]">{label}</div>
        {sublabel && <div className="text-[11px] text-[var(--text-muted)]">{sublabel}</div>}
      </div>
    </div>
  );
};

const BadgeIcon: React.FC<{ id: string; className?: string }> = ({ id, className }) => {
  switch (id) {
    case 'first-sub':
      return <Sparkles className={className} />;
    case 'doc-master':
      return <FileCheck2 className={className} />;
    case 'batch-expert':
      return <Layers className={className} />;
    case 'accuracy-champ':
    case 'qc-excellence':
      return <ShieldCheck className={className} />;
    case 'exception-resolver':
      return <Target className={className} />;
    case 'sla-hero':
      return <Zap className={className} />;
    case 'collab-champ':
      return <Handshake className={className} />;
    case 'ai-explorer':
    case 'automation-spec':
      return <Cpu className={className} />;
    case 'ci-champion':
      return <TrendingUp className={className} />;
    default:
      return <Award className={className} />;
  }
};

export const Badge3DCard: React.FC<{ badge: BadgeItem }> = ({ badge }) => {
  const pct = Math.min(100, Math.round((badge.progress / badge.target) * 100));

  const accentClasses =
    badge.accent === 'mint'
      ? 'from-emerald-500 to-teal-600 shadow-emerald-500/30'
      : badge.accent === 'purple'
        ? 'from-purple-600 to-indigo-600 shadow-purple-500/30'
        : badge.accent === 'cyan'
          ? 'from-cyan-500 to-blue-600 shadow-cyan-500/30'
          : badge.accent === 'amber'
            ? 'from-amber-500 to-orange-600 shadow-amber-500/30'
            : 'from-blue-600 to-indigo-600 shadow-blue-500/30';

  return (
    <div className="perspective-3d">
      <div
        className={`tilt-3d bento-card p-4 h-full flex flex-col justify-between ${
          badge.earned ? '' : 'opacity-85'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-3">
            <div
              className={`relative w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${
                badge.earned
                  ? `bg-gradient-to-br ${accentClasses} text-white`
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              <BadgeIcon id={badge.id} className="w-6 h-6" />
              {!badge.earned && (
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-slate-700 text-white flex items-center justify-center">
                  <Lock className="w-3 h-3" />
                </span>
              )}
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                badge.earned
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-500/15 text-[var(--text-muted)]'
              }`}
            >
              {badge.earned ? 'Earned' : `+${badge.xpBonus} XP`}
            </span>
          </div>

          <h4 className="mt-3 text-sm font-display font-bold text-[var(--text-primary)]">{badge.name}</h4>
          <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">{badge.description}</p>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mb-1">
            <span>{badge.category}</span>
            <span className="font-mono-code">
              {badge.progress}/{badge.target}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                badge.earned
                  ? 'bg-gradient-to-r from-emerald-500 to-cyan-500'
                  : 'bg-gradient-to-r from-blue-500 to-purple-500'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export const ConfettiBurst: React.FC<{ triggerKey: number }> = ({ triggerKey }) => {
  const { reducedMotion, celebrationsEnabled } = useUniverse();
  if (!triggerKey || reducedMotion || !celebrationsEnabled) return null;

  const pieces = Array.from({ length: 18 }).map((_, i) => ({
    id: `${triggerKey}-${i}`,
    x: (i - 9) * 26 + (i % 3) * 8,
    y: -60 - (i % 4) * 25,
    color: ['#2563EB', '#6D28D9', '#06B6D4', '#10B981'][i % 4],
    rotate: (i % 2 === 0 ? 1 : -1) * (120 + i * 18),
  }));

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center overflow-hidden" aria-hidden="true">
      <div className="relative w-10 h-10">
        {pieces.map((p) => (
          <motion.span
            key={p.id}
            initial={{ opacity: 1, x: 0, y: 0, scale: 0.7, rotate: 0 }}
            animate={{ opacity: 0, x: p.x, y: p.y + 180, scale: 1, rotate: p.rotate }}
            transition={{ duration: 1.15, ease: 'easeOut' }}
            style={{ backgroundColor: p.color }}
            className="absolute left-4 top-2 w-2.5 h-2.5 rounded-sm"
          />
        ))}
      </div>
    </div>
  );
};

export const XPToastOverlay: React.FC = () => {
  const { toasts } = useUniverse();
  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-blue-500/25 bg-[var(--bg-glass-strong)] backdrop-blur-xl px-4 py-3 shadow-xl"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white flex items-center justify-center shrink-0">
              {t.tone === 'xp' ? <Sparkles className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{t.message}</p>
              {t.xp && (
                <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  +{t.xp} Quality XP Verified
                </p>
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
