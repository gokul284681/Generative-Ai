import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileSearch,
  Info,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { SLAStatus, SubmissionStatus } from '../types/portal';

export function SubmissionStatusChip({ status }: { status: SubmissionStatus }) {
  switch (status) {
    case 'Approved':
    case 'Closed':
      return (
        <span className="chip chip-success">
          <CheckCircle2 size={13} aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    case 'Declined':
    case 'Referred':
      return (
        <span className="chip chip-error">
          <AlertCircle size={13} aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    case 'Pending Information':
    case 'QC Review':
      return (
        <span className="chip chip-warning">
          <AlertTriangle size={13} aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    case 'AI Processing':
    case 'Underwriting Review':
    case 'Intake Review':
      return (
        <span className="chip chip-info">
          <Sparkles size={13} aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    default:
      return (
        <span className="chip chip-neutral">
          <Clock size={13} aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
  }
}

export function SLAChip({ status, due }: { status: SLAStatus; due?: string }) {
  const cls =
    status === 'On Track' ? 'chip-success' : status === 'At Risk' ? 'chip-warning' : 'chip-error';
  const Icon = status === 'On Track' ? CheckCircle2 : status === 'At Risk' ? Clock : ShieldAlert;
  return (
    <span className={`chip ${cls}`}>
      <Icon size={13} aria-hidden="true" />
      <span>{status}</span>
      {due ? <span className="tabular-nums">({due})</span> : null}
    </span>
  );
}

export function ConfidenceChip({ score, verified }: { score: number; verified?: boolean }) {
  if (verified) {
    return (
      <span className="chip chip-success tabular-nums">
        <CheckCircle2 size={13} aria-hidden="true" />
        <span>Verified · {score}%</span>
      </span>
    );
  }
  if (score >= 90) {
    return (
      <span className="chip chip-info tabular-nums">
        <Info size={13} aria-hidden="true" />
        <span>High · {score}%</span>
      </span>
    );
  }
  if (score >= 75) {
    return (
      <span className="chip chip-warning tabular-nums">
        <FileSearch size={13} aria-hidden="true" />
        <span>Review · {score}%</span>
      </span>
    );
  }
  return (
    <span className="chip chip-error tabular-nums">
      <AlertCircle size={13} aria-hidden="true" />
      <span>Low · {score}%</span>
    </span>
  );
}
