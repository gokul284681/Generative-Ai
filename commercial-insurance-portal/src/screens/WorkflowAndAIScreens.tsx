import { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  GitBranch,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import type { AIExceptionItem } from '../types/portal';

/* ==========================================================================
   Screen 11 — Workflow Designer
   ========================================================================== */
const NODE_LIBRARY = [
  'Submission received',
  'File upload',
  'File validation',
  'Document classification',
  'OCR',
  'Data extraction',
  'Business rule validation',
  'Duplicate detection',
  'Completeness check',
  'Human review',
  'QC approval',
  'Underwriting review',
  'Approval',
  'Notification',
  'Archive',
];

interface CanvasNode {
  id: string;
  label: string;
  x: number;
  y: number;
  slaHours: number;
  retries: number;
  condition?: string;
}

export function WorkflowDesignerScreen({ onToast }: { onToast: (msg: string) => void }) {
  const [version, setVersion] = useState<'v2.4 (Draft)' | 'v2.3 (Published)'>('v2.4 (Draft)');
  const [nodes, setNodes] = useState<CanvasNode[]>([
    { id: 'n1', label: 'Submission received', x: 24, y: 40, slaHours: 1, retries: 0 },
    { id: 'n2', label: 'Duplicate detection', x: 220, y: 40, slaHours: 1, retries: 1, condition: 'SHA-256 + FEIN match' },
    { id: 'n3', label: 'Document classification', x: 420, y: 40, slaHours: 2, retries: 2 },
    { id: 'n4', label: 'Data extraction', x: 24, y: 170, slaHours: 2, retries: 2, condition: 'Conf >= 92% fast-track' },
    { id: 'n5', label: 'QC approval', x: 220, y: 170, slaHours: 8, retries: 0, condition: 'Critical fields verified' },
    { id: 'n6', label: 'Underwriting review', x: 420, y: 170, slaHours: 24, retries: 0 },
  ]);
  const [selectedId, setSelectedId] = useState('n4');
  const [simResult, setSimResult] = useState<string | null>(null);

  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];

  const addNodeFromLibrary = (label: string) => {
    const id = `n-${Date.now()}`;
    const newNode: CanvasNode = {
      id,
      label,
      x: 40 + ((nodes.length * 60) % 420),
      y: 290,
      slaHours: 4,
      retries: 1,
    };
    setNodes((prev) => [...prev, newNode]);
    setSelectedId(id);
    onToast(`Added "${label}" node to workflow canvas`);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Governance & Admin</span>
            <span>/</span>
            <span>Workflow Designer</span>
          </div>
          <h1 className="page-title">Visual Workflow Designer</h1>
          <p className="page-subtitle">
            Commercial Property Intake & Underwriting Flow · Versioned rules, SLA timers, and test simulation
          </p>
        </div>
        <div className="header-actions">
          <span className="chip chip-info">
            <GitBranch size={13} />
            <span>{version}</span>
          </span>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setVersion('v2.3 (Published)');
              onToast('Rolled back workflow definition to published v2.3');
            }}
          >
            <RotateCcw size={13} />
            <span>Rollback v2.3</span>
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() =>
              setSimResult(
                'Simulation PASSED (SUB-TEST-901): Routed 4 docs -> Duplicate check clean -> Conf 52% on Prior Claims triggered Human Review branch.'
              )
            }
          >
            <Play size={13} />
            <span>Simulate Test Submission</span>
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              setVersion('v2.4 (Draft)');
              onToast('Published Workflow v2.4 to production engine (audit logged)');
            }}
          >
            Publish Version
          </button>
        </div>
      </div>

      <div className="doc-workspace" style={{ gridTemplateColumns: '22% 52% 26%', minHeight: 540 }}>
        {/* Left: Node Library */}
        <section className="doc-panel">
          <div className="doc-panel-header">
            <strong style={{ fontSize: 13 }}>Node Library (15)</strong>
          </div>
          <div className="doc-panel-body" style={{ display: 'grid', gap: 6 }}>
            {NODE_LIBRARY.map((item) => (
              <button
                key={item}
                className="btn btn-secondary btn-sm"
                style={{ justifyContent: 'space-between' }}
                onClick={() => addNodeFromLibrary(item)}
              >
                <span>{item}</span>
                <Plus size={13} />
              </button>
            ))}
          </div>
        </section>

        {/* Centre: Interactive Canvas */}
        <section className="doc-panel">
          <div className="doc-panel-header">
            <strong style={{ fontSize: 13 }}>Workflow Canvas</strong>
            <span style={{ fontSize: 12, color: 'var(--color-secondary-text)' }}>
              {nodes.length} nodes connected · Exception routes active
            </span>
          </div>
          <div
            className="doc-panel-body"
            style={{
              background:
                'radial-gradient(circle, var(--color-border) 1px, transparent 1px)',
              backgroundSize: '18px 18px',
              position: 'relative',
              minHeight: 420,
            }}
          >
            {nodes.map((node, index) => {
              const isSelected = node.id === selectedNode?.id;
              return (
                <button
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  style={{
                    position: 'absolute',
                    left: node.x,
                    top: node.y,
                    width: 174,
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: `2px solid ${isSelected ? 'var(--color-primary)' : 'var(--color-border-strong)'}`,
                    background: 'var(--color-surface)',
                    boxShadow: 'var(--shadow-sm)',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--color-primary)' }}>
                    STEP {index + 1} · SLA {node.slaHours}h
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 12.5, marginTop: 2 }}>{node.label}</div>
                  {node.condition && (
                    <div style={{ fontSize: 11, color: 'var(--color-secondary-text)', marginTop: 3 }}>
                      {node.condition}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          {simResult && (
            <div className="banner banner-success" style={{ borderRadius: 0 }}>
              <CheckCircle2 size={16} />
              <span>{simResult}</span>
            </div>
          )}
        </section>

        {/* Right: Properties */}
        <section className="doc-panel">
          <div className="doc-panel-header">
            <strong style={{ fontSize: 13 }}>Node Properties</strong>
          </div>
          {selectedNode && (
            <div className="doc-panel-body" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
              <div>
                <label className="field-label">Step Label</label>
                <input
                  className="input input-sm"
                  value={selectedNode.label}
                  onChange={(e) =>
                    setNodes((prev) =>
                      prev.map((n) => (n.id === selectedNode.id ? { ...n, label: e.target.value } : n))
                    )
                  }
                />
              </div>
              <div>
                <label className="field-label">SLA Timer (Hours)</label>
                <input
                  className="input input-sm tabular-nums"
                  type="number"
                  value={selectedNode.slaHours}
                  onChange={(e) =>
                    setNodes((prev) =>
                      prev.map((n) =>
                        n.id === selectedNode.id ? { ...n, slaHours: Number(e.target.value) } : n
                      )
                    )
                  }
                />
              </div>
              <div>
                <label className="field-label">Max Automatic Retries</label>
                <input
                  className="input input-sm tabular-nums"
                  type="number"
                  value={selectedNode.retries}
                  onChange={(e) =>
                    setNodes((prev) =>
                      prev.map((n) =>
                        n.id === selectedNode.id ? { ...n, retries: Number(e.target.value) } : n
                      )
                    )
                  }
                />
              </div>
              <div>
                <label className="field-label">Branch / Exception Condition</label>
                <input
                  className="input input-sm"
                  value={selectedNode.condition ?? ''}
                  placeholder="e.g. Confidence < 75% -> Exception Queue"
                  onChange={(e) =>
                    setNodes((prev) =>
                      prev.map((n) => (n.id === selectedNode.id ? { ...n, condition: e.target.value } : n))
                    )
                  }
                />
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

/* ==========================================================================
   Screen 12 — AI Agent & Exception Centre
   ========================================================================== */
export function AIExceptionsScreen({
  exceptions,
  onResolveException,
  onInspectDocument,
}: {
  exceptions: AIExceptionItem[];
  onResolveException: (id: string, action: 'Resolved' | 'Escalated', justification: string) => void;
  onInspectDocument: (subId: string, docId: string) => void;
}) {
  const [catFilter, setCatFilter] = useState('All');
  const [overrideTarget, setOverrideTarget] = useState<AIExceptionItem | null>(null);
  const [justification, setJustification] = useState('');

  const filtered =
    catFilter === 'All' ? exceptions : exceptions.filter((e) => e.category === catFilter);

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Governance & Admin</span>
            <span>/</span>
            <span>AI Agent & Exception Centre</span>
          </div>
          <h1 className="page-title">AI Agent Activity & Exception Centre</h1>
          <p className="page-subtitle">
            Full visibility into automated agent actions, exception categories, and mandatory human-approval guardrails.
          </p>
        </div>
      </div>

      <div className="banner banner-info">
        <Bot size={17} />
        <span>
          <strong>Governance Policy:</strong> Autonomous AI agents may classify, extract, validate, and route exceptions,
          but are strictly blocked from silently approving or declining underwriting submissions.
        </span>
      </div>

      <div className="card card-compact" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <label className="field-label" style={{ margin: 0 }}>Exception Category:</label>
        <select
          className="select select-sm"
          style={{ width: 'auto' }}
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
        >
          <option value="All">All 9 Categories</option>
          <option>Unreadable document</option>
          <option>Unsupported format</option>
          <option>Unknown document type</option>
          <option>Missing mandatory fields</option>
          <option>Conflicting information</option>
          <option>Duplicate document</option>
          <option>Low-confidence extraction</option>
          <option>Validation failure</option>
          <option>Workflow failure</option>
        </select>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Exception / Agent</th>
              <th>Submission & Document</th>
              <th>Category</th>
              <th>Action & Evidence Detail</th>
              <th>Human Gate</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((ex) => (
              <tr key={ex.id}>
                <td>
                  <div className="font-mono" style={{ fontWeight: 600 }}>{ex.id}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>{ex.agentName}</div>
                </td>
                <td>
                  <div className="font-mono">{ex.submissionId}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-secondary-text)' }}>{ex.filename}</div>
                </td>
                <td>
                  <span
                    className={`chip ${
                      ex.severity === 'Critical'
                        ? 'chip-error'
                        : ex.severity === 'High'
                        ? 'chip-warning'
                        : 'chip-info'
                    }`}
                  >
                    <AlertTriangle size={12} />
                    <span>{ex.category}</span>
                  </span>
                </td>
                <td style={{ maxWidth: 320 }}>
                  <div style={{ fontWeight: 600, fontSize: 12.5 }}>{ex.actionPerformed}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-secondary-text)' }}>{ex.detail}</div>
                </td>
                <td>
                  {ex.humanApprovalRequired ? (
                    <span className="chip chip-warning">
                      <ShieldAlert size={12} />
                      <span>Approval Required</span>
                    </span>
                  ) : (
                    <span className="chip chip-neutral">Auto-Routed</span>
                  )}
                </td>
                <td>
                  <span className={`chip ${ex.status === 'Resolved' ? 'chip-success' : 'chip-warning'}`}>
                    {ex.status}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => onInspectDocument(ex.submissionId, ex.documentId)}
                    >
                      Inspect
                    </button>
                    {ex.status !== 'Resolved' && (
                      <button className="btn btn-primary btn-sm" onClick={() => setOverrideTarget(ex)}>
                        Resolve / Override
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {overrideTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Resolve or Override Exception">
          <div className="modal-card">
            <div style={{ padding: 18, borderBottom: '1px solid var(--color-border)', fontWeight: 700 }}>
              Resolve / Override {overrideTarget.id}
            </div>
            <div style={{ padding: 18, display: 'grid', gap: 12 }}>
              <div style={{ fontSize: 13 }}>
                <strong>{overrideTarget.category}:</strong> {overrideTarget.detail}
              </div>
              <div>
                <label className="field-label">Audit Justification *</label>
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder="Explain source correction or override rationale..."
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                />
              </div>
            </div>
            <div
              style={{
                padding: 14,
                borderTop: '1px solid var(--color-border)',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
              }}
            >
              <button className="btn btn-secondary btn-sm" onClick={() => setOverrideTarget(null)}>
                Cancel
              </button>
              <button
                className="btn btn-secondary btn-sm"
                disabled={!justification.trim()}
                onClick={() => {
                  onResolveException(overrideTarget.id, 'Escalated', justification.trim());
                  setOverrideTarget(null);
                  setJustification('');
                }}
              >
                Escalate
              </button>
              <button
                className="btn btn-primary btn-sm"
                disabled={!justification.trim()}
                onClick={() => {
                  onResolveException(overrideTarget.id, 'Resolved', justification.trim());
                  setOverrideTarget(null);
                  setJustification('');
                }}
              >
                Mark Resolved
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
