import React, { useState } from 'react';
import {
  Activity,
  Archive,
  Bell,
  Bot,
  CheckCircle2,
  Cpu,
  FileSearch,
  Gavel,
  GitBranch,
  Play,
  Plus,
  ScanText,
  ShieldCheck,
  UploadCloud,
  UserCheck,
} from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';
import { AUDIT_LOGS } from '../data/mockUniverse';

interface WorkflowNodeItem {
  id: string;
  type:
    | 'Upload'
    | 'Classification'
    | 'OCR'
    | 'Extraction'
    | 'Validation'
    | 'Decision'
    | 'Human Review'
    | 'Approval'
    | 'AI Agent'
    | 'Notification'
    | 'Archival';
  title: string;
  rule: string;
  x: number;
  y: number;
}

const INITIAL_NODES: WorkflowNodeItem[] = [
  { id: 'n1', type: 'Upload', title: 'Broker Intake Upload', rule: 'SHA-256 Duplicate Check', x: 20, y: 40 },
  { id: 'n2', type: 'Classification', title: 'AI Doc Classifier', rule: 'ACORD / Loss Run / SOV', x: 220, y: 40 },
  { id: 'n3', type: 'OCR', title: 'OCR + Layout Engine', rule: 'Table & Stamp Extraction', x: 420, y: 40 },
  { id: 'n4', type: 'Extraction', title: 'Field & Evidence Pin', rule: 'Bounding Box Trace', x: 620, y: 40 },
  { id: 'n5', type: 'Validation', title: 'Cross-Doc Validation', rule: 'SOV vs ACORD TIV', x: 620, y: 170 },
  { id: 'n6', type: 'Decision', title: 'Confidence Gate (>=88%)', rule: 'Route Low-Conf to Human', x: 420, y: 170 },
  { id: 'n7', type: 'Human Review', title: 'QC Evidence Audit', rule: 'Verify Discrepancies', x: 220, y: 170 },
  { id: 'n8', type: 'AI Agent', title: 'Aria Risk Brief Agent', rule: 'Summarize + Cite Pages', x: 20, y: 170 },
  { id: 'n9', type: 'Approval', title: 'Authority Sign-Off', rule: 'Tiered TIV Rules', x: 220, y: 295 },
  { id: 'n10', type: 'Notification', title: 'Broker & UW Alert', rule: 'SLA Webhook + Email', x: 420, y: 295 },
  { id: 'n11', type: 'Archival', title: 'Immutable Vault', rule: '7-Year Retention Policy', x: 620, y: 295 },
];

export const WorkflowDesignerScreen: React.FC = () => {
  const { reducedMotion, awardXP } = useUniverse();
  const [nodes, setNodes] = useState<WorkflowNodeItem[]>(INITIAL_NODES);
  const [selectedId, setSelectedId] = useState('n5');
  const [simStep, setSimStep] = useState<number | null>(null);
  const [version, setVersion] = useState('v2.4 (Published)');

  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];

  const iconForType = (type: WorkflowNodeItem['type']) => {
    switch (type) {
      case 'Upload':
        return UploadCloud;
      case 'Classification':
        return FileSearch;
      case 'OCR':
        return ScanText;
      case 'Extraction':
        return Cpu;
      case 'Validation':
        return ShieldCheck;
      case 'Decision':
        return GitBranch;
      case 'Human Review':
        return UserCheck;
      case 'Approval':
        return Gavel;
      case 'AI Agent':
        return Bot;
      case 'Notification':
        return Bell;
      default:
        return Archive;
    }
  };

  const runSimulation = () => {
    setSimStep(0);
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      if (idx >= nodes.length) {
        window.clearInterval(timer);
        setSimStep(null);
        awardXP(25, 'Simulated 11-node AI Document Workflow cleanly', 'Workflow v2.4', 'Accuracy');
      } else {
        setSimStep(idx);
      }
    }, 240);
  };

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      <div className="bento-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-display font-extrabold text-[var(--text-primary)]">
            Visual AI Workflow Designer
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Orchestrate all 11 intake, AI extraction, human-in-the-loop, approval, and archival nodes • Version: {version}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={runSimulation}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow"
          >
            <Play className="w-3.5 h-3.5" /> Test Workflow Run
          </button>
          <button
            type="button"
            onClick={() => {
              setNodes((prev) => [
                ...prev,
                {
                  id: `n-${Date.now()}`,
                  type: 'Notification',
                  title: 'Escalation Webhook',
                  rule: 'Trigger at SLA < 4h',
                  x: 20,
                  y: 295,
                },
              ]);
              setVersion('v2.5 (Draft)');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Add Node
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive Node Canvas */}
        <div className="lg:col-span-8 bento-card p-4 overflow-x-auto">
          <div className="relative min-w-[780px] h-[390px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 overflow-hidden">
            {/* Animated SVG Connectors */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
              {nodes.slice(0, -1).map((node, idx) => {
                const next = nodes[idx + 1];
                const x1 = node.x + 85;
                const y1 = node.y + 34;
                const x2 = next.x + 85;
                const y2 = next.y + 34;
                return (
                  <line
                    key={`${node.id}-${next.id}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#06B6D4"
                    strokeOpacity={simStep === idx ? 0.95 : 0.45}
                    strokeWidth={simStep === idx ? 3 : 2}
                    className={!reducedMotion ? 'animate-flow-dash' : ''}
                  />
                );
              })}
            </svg>

            {nodes.map((node, idx) => {
              const Icon = iconForType(node.type);
              const active = node.id === selectedId || simStep === idx;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedId(node.id)}
                  style={{ left: node.x, top: node.y }}
                  className={`absolute w-[170px] rounded-2xl border p-3 text-left transition-all shadow-md ${
                    active
                      ? 'border-purple-500 bg-purple-600/15 scale-[1.03]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-blue-500/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase text-blue-600 dark:text-cyan-400">
                    <span>{node.type}</span>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="mt-1 text-xs font-bold text-[var(--text-primary)] truncate">
                    {node.title}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)] truncate">{node.rule}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Node Inspector & Execution History */}
        <aside className="lg:col-span-4 bento-card p-5 space-y-4">
          <h2 className="text-sm font-display font-bold text-[var(--text-primary)]">
            Node Configuration
          </h2>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2 text-xs">
            <div className="text-[11px] font-bold uppercase text-purple-600 dark:text-purple-400">
              {selectedNode.type}
            </div>
            <div className="text-sm font-bold text-[var(--text-primary)]">{selectedNode.title}</div>
            <div className="text-[var(--text-secondary)]">Rule: {selectedNode.rule}</div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
              Error Handler: Retry 2x → Dead-letter Exception Queue
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-[var(--text-muted)] uppercase">
              Recent Execution Runs
            </div>
            {[
              { id: 'RUN-412', status: 'Passed (11/11 nodes)', time: '18:32' },
              { id: 'RUN-411', status: 'Routed to QC (Loss Variance)', time: '17:50' },
            ].map((run) => (
              <div
                key={run.id}
                className="rounded-xl border border-[var(--border-subtle)] p-2.5 flex items-center justify-between text-xs"
              >
                <span className="font-mono-code font-bold">{run.id}</span>
                <span className="text-emerald-600 dark:text-emerald-400">{run.status}</span>
                <span className="text-[var(--text-muted)]">{run.time}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};

export const AnalyticsScreen: React.FC = () => {
  const metrics = [
    { label: 'Monthly Processing Volume', value: '4,820 docs', sub: '+14% YoY' },
    { label: 'Classification Accuracy', value: '98.4%', sub: 'ACORD, Loss Runs, SOV' },
    { label: 'Extraction Accuracy', value: '96.4%', sub: '+2.4% after QC feedback' },
    { label: 'QC Acceptance Rate', value: '97.9%', sub: 'Target >= 95%' },
    { label: 'Manual Intervention Rate', value: '11.8%', sub: 'Down from 19.2%' },
    { label: 'Avoidable Rework Rate', value: '2.3%', sub: '-0.8% QoQ improvement' },
    { label: 'SLA Adherence', value: '98.1%', sub: 'Zero critical breach' },
    { label: 'Sustainable Engagement', value: '91%', sub: 'Quality-weighted (no speed ranking)' },
  ];

  const volumeBars = [
    { month: 'Jul', vol: 68, acc: 93 },
    { month: 'Aug', vol: 74, acc: 94 },
    { month: 'Sep', vol: 81, acc: 95 },
    { month: 'Oct', vol: 86, acc: 96 },
    { month: 'Nov', vol: 92, acc: 97 },
    { month: 'Dec', vol: 98, acc: 98 },
  ];

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      <div className="bento-card p-5">
        <h1 className="text-xl font-display font-extrabold text-[var(--text-primary)]">
          Analytics &amp; Management Intelligence
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          Operational accuracy, SLA performance, rework trends, and healthy team engagement—without equating individual speed with quality
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <div key={m.label} className="bento-card p-4">
            <div className="text-xs font-semibold text-[var(--text-muted)]">{m.label}</div>
            <div className="mt-1.5 text-2xl font-display font-extrabold text-[var(--text-primary)]">
              {m.value}
            </div>
            <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">{m.sub}</div>
          </div>
        ))}
      </div>

      <div className="bento-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-display font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-500" /> Volume vs. Verified Extraction Accuracy (6-Month Trend)
          </h2>
          <span className="text-xs text-[var(--text-muted)]">Quality &amp; throughput rise together</span>
        </div>

        <div className="grid grid-cols-6 gap-4 items-end h-48 pt-6">
          {volumeBars.map((bar) => (
            <div key={bar.month} className="flex flex-col items-center gap-2 h-full justify-end">
              <div className="w-full flex items-end justify-center gap-1.5 h-36">
                <div
                  title={`Volume Index: ${bar.vol}`}
                  style={{ height: `${bar.vol}%` }}
                  className="w-5 rounded-t-lg bg-gradient-to-t from-blue-600 to-cyan-400"
                />
                <div
                  title={`Accuracy: ${bar.acc}%`}
                  style={{ height: `${bar.acc}%` }}
                  className="w-5 rounded-t-lg bg-gradient-to-t from-purple-600 to-emerald-400"
                />
              </div>
              <div className="text-xs font-semibold text-[var(--text-secondary)]">{bar.month}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AdminAuditScreen: React.FC = () => {
  const {
    gamificationEnabled,
    setGamificationEnabled,
    celebrationsEnabled,
    setCelebrationsEnabled,
    aiConfidenceGate,
    setAiConfidenceGate,
    notify,
  } = useUniverse();

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      <div className="bento-card p-5">
        <h1 className="text-xl font-display font-extrabold text-[var(--text-primary)]">
          Administration, AI Governance &amp; Audit Ledger
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          Configure RBAC policies, OCR human-review confidence gates, gamification guardrails, and review immutable audit logs
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 bento-card p-5 space-y-4">
          <h2 className="text-sm font-display font-bold text-[var(--text-primary)]">
            AI &amp; Gamification Controls
          </h2>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3 text-xs cursor-pointer">
            <div>
              <div className="font-bold text-[var(--text-primary)]">Enable Platform Gamification</div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Administrators may disable XP/Badges tenant-wide
              </div>
            </div>
            <input
              type="checkbox"
              checked={gamificationEnabled}
              onChange={(e) => {
                setGamificationEnabled(e.target.checked);
                notify(`Gamification ${e.target.checked ? 'enabled' : 'disabled'} by Administrator.`, 'info');
              }}
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3 text-xs cursor-pointer">
            <div>
              <div className="font-bold text-[var(--text-primary)]">Allow Milestone Celebrations</div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Already disabled on Underwriting &amp; Approval screens
              </div>
            </div>
            <input
              type="checkbox"
              checked={celebrationsEnabled}
              onChange={(e) => setCelebrationsEnabled(e.target.checked)}
            />
          </label>

          <div className="rounded-xl border border-[var(--border-subtle)] p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between font-bold">
              <span>AI Auto-Route Confidence Gate</span>
              <span className="font-mono-code text-blue-600 dark:text-cyan-400">{aiConfidenceGate}%</span>
            </div>
            <input
              type="range"
              min={70}
              max={98}
              value={aiConfidenceGate}
              onChange={(e) => setAiConfidenceGate(Number(e.target.value))}
              className="w-full"
            />
            <p className="text-[11px] text-[var(--text-muted)]">
              Any extracted field below {aiConfidenceGate}% automatically routes to Human-in-the-Loop QC.
            </p>
          </div>
        </section>

        <section className="lg:col-span-7 bento-card p-5 space-y-3">
          <h2 className="text-sm font-display font-bold text-[var(--text-primary)]">
            Immutable Security &amp; AI Traceability Audit Log
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2 px-2">Time</th>
                  <th className="py-2 px-2">Actor</th>
                  <th className="py-2 px-2">Action</th>
                  <th className="py-2 px-2">AI / Evidence Trace</th>
                  <th className="py-2 px-2">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {AUDIT_LOGS.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-2 font-mono-code text-[11px] text-[var(--text-muted)]">
                      {log.timestamp}
                    </td>
                    <td className="py-2.5 px-2 font-semibold">
                      {log.actor}
                      <div className="text-[10px] text-[var(--text-muted)]">{log.role}</div>
                    </td>
                    <td className="py-2.5 px-2">{log.action}</td>
                    <td className="py-2.5 px-2 font-mono-code text-[11px]">{log.aiTrace}</td>
                    <td className="py-2.5 px-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="w-3 h-3" /> {log.outcome}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
