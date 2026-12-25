"use client";

import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

export type SemanticTone =
  | "success"
  | "warning"
  | "error"
  | "info"
  | "processing"
  | "pending"
  | "review"
  | "gold"
  | "neutral";

const TONE_MAP: Record<SemanticTone, { cls: string; Icon: React.ComponentType<{ className?: string }> }> = {
  success: { cls: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300", Icon: CheckCircle2 },
  warning: { cls: "border-amber-500/40 bg-amber-500/15 text-amber-300", Icon: AlertTriangle },
  error: { cls: "border-rose-500/40 bg-rose-500/15 text-rose-300", Icon: AlertCircle },
  info: { cls: "border-sapphire/50 bg-sapphire/20 text-iceBlue", Icon: Info },
  processing: { cls: "border-electricBlue/60 bg-electricBlue/25 text-iceBlue", Icon: Loader2 },
  pending: { cls: "border-paleBlue/40 bg-royalIndigo/40 text-paleBlue", Icon: Clock },
  review: { cls: "border-amber-400/45 bg-amber-500/15 text-amber-200", Icon: ShieldAlert },
  gold: { cls: "border-sagaGold/55 bg-sagaGold/15 text-sagaGold", Icon: Sparkles },
  neutral: { cls: "border-paleBlue/25 bg-sapphireDeep/60 text-iceBlue", Icon: Info },
};

export function StatusChip({
  label,
  tone = "neutral",
  spin = false,
}: {
  label: string;
  tone?: SemanticTone;
  spin?: boolean;
}) {
  const { cls, Icon } = TONE_MAP[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${cls}`}
    >
      <Icon className={`h-3.5 w-3.5 shrink-0 ${spin ? "animate-spin" : ""}`} />
      <span>{label}</span>
    </span>
  );
}

export function GlassPanel({
  children,
  className = "",
  title,
  subtitle,
  rightSlot,
}: {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}) {
  return (
    <section className={`glass-panel rounded-2xl p-5 transition-shadow duration-200 ${className}`}>
      {(title || rightSlot) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-paleBlue/15 pb-3">
          <div>
            {title && <h2 className="font-display text-base font-semibold tracking-wide text-sagaWhite">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-iceBlue/75">{subtitle}</p>}
          </div>
          {rightSlot && <div className="flex items-center gap-2">{rightSlot}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  tone = "info",
  onClick,
  badge,
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: SemanticTone;
  onClick?: () => void;
  badge?: string;
}) {
  const interactive = Boolean(onClick);
  return (
    <div
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (interactive && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick?.();
        }
      }}
      className={`glass-panel min-w-0 overflow-hidden rounded-xl p-4 transition-all duration-150 ${
        interactive
          ? "cursor-pointer hover:-translate-y-0.5 hover:border-sagaGold/55 focus-visible:ring-2 focus-visible:ring-sagaGold"
          : ""
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-paleBlue/85">{label}</span>
        {badge && <StatusChip label={badge} tone={tone} />}
      </div>
      <div className="tabular-nums mt-2 text-2xl font-semibold text-sagaWhite">{value}</div>
      {hint && <p className="mt-1 text-xs text-iceBlue/70">{hint}</p>}
    </div>
  );
}

export function ConfidenceBar({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) {
    return <span className="text-xs text-iceBlue/60">Unscored</span>;
  }
  const pct = Math.round(value * 100);
  const barColor = pct >= 85 ? "bg-emerald-400" : pct >= 70 ? "bg-amber-400" : "bg-rose-400";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-midnight/80">
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
      </div>
      <span className="tabular-nums text-xs text-iceBlue">{pct}%</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-paleBlue/25 bg-midnight/35 p-8 text-center">
      <p className="font-display text-sm font-semibold text-sagaWhite">{title}</p>
      <p className="mt-1 max-w-md text-xs text-iceBlue/75">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SkeletonBlock({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 w-full animate-pulse rounded-lg bg-royalIndigo/45" />
      ))}
    </div>
  );
}
