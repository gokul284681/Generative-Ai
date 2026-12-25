import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileArchive,
  Layers,
  PauseCircle,
  Play,
  RefreshCw,
} from 'lucide-react';
import type { BatchJob } from '../types/portal';

interface BatchProcessingScreenProps {
  batches: BatchJob[];
  onRetryFailed: (batchId: string) => void;
  onCreateBatch: (batch: BatchJob) => void;
  onToast: (msg: string) => void;
}

export function BatchProcessingScreen({
  batches,
  onRetryFailed,
  onCreateBatch,
  onToast,
}: BatchProcessingScreenProps) {
  const [selectedBatchId, setSelectedBatchId] = useState(batches[0]?.id ?? '');
  const [showNewModal, setShowNewModal] = useState(false);
  const [newName, setNewName] = useState('Regional_Brokers_Q1_Batch.zip');
  const [newLine, setNewLine] = useState('Commercial Property');

  const activeBatch = batches.find((b) => b.id === selectedBatchId) ?? batches[0];

  const totalFiles = batches.reduce((acc, b) => acc + b.totalFiles, 0);
  const totalProcessed = batches.reduce((acc, b) => acc + b.processed, 0);
  const totalFailed = batches.reduce((acc, b) => acc + b.failed, 0);
  const totalExceptions = batches.reduce((acc, b) => acc + b.exceptions, 0);

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Processing</span>
            <span>/</span>
            <span>Batch Processing Centre</span>
          </div>
          <h1 className="page-title">Batch Processing Centre</h1>
          <p className="page-subtitle">
            High-volume ZIP/SFTP ingestion with independent Ingestion, AI Processing, and QC completion tracking.
          </p>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary btn-sm" onClick={() => setShowNewModal(true)}>
            <FileArchive size={14} />
            <span>Create New Batch</span>
          </button>
        </div>
      </div>

      {/* Metrics */}
      <section className="bento-grid-4">
        <div className="kpi-card" style={{ cursor: 'default' }}>
          <div className="kpi-label">
            <span>Total Files Received</span>
            <Layers size={15} color="var(--color-primary)" />
          </div>
          <div className="kpi-value">{totalFiles}</div>
          <div className="kpi-delta">Across {batches.length} active batches</div>
        </div>
        <div className="kpi-card" style={{ cursor: 'default' }}>
          <div className="kpi-label">
            <span>Successfully Processed</span>
            <CheckCircle2 size={15} color="var(--color-success)" />
          </div>
          <div className="kpi-value">{totalProcessed}</div>
          <div className="kpi-delta">Originals preserved in immutable vault</div>
        </div>
        <div className="kpi-card" style={{ cursor: 'default' }}>
          <div className="kpi-label">
            <span>Files Requiring Review</span>
            <AlertCircle size={15} color="var(--color-warning)" />
          </div>
          <div className="kpi-value">{totalExceptions}</div>
          <div className="kpi-delta">Routed to Processor & QC queues</div>
        </div>
        <div className="kpi-card" style={{ cursor: 'default' }}>
          <div className="kpi-label">
            <span>Failed Files (Isolated)</span>
            <AlertCircle size={15} color="var(--color-error)" />
          </div>
          <div className="kpi-value">{totalFailed}</div>
          <div className="kpi-delta">Avg batch time: 3m 42s</div>
        </div>
      </section>

      {/* Batch Table */}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Batch ID</th>
              <th>Batch Name</th>
              <th>Source / Line</th>
              <th>Files</th>
              <th>Ingestion</th>
              <th>AI Extraction</th>
              <th>QC Verified</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {batches.map((b) => (
              <tr
                key={b.id}
                className={b.id === activeBatch?.id ? 'selected-row' : ''}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedBatchId(b.id)}
              >
                <td className="font-mono" style={{ fontWeight: 600 }}>
                  {b.id}
                </td>
                <td>
                  <div style={{ fontWeight: 600 }}>{b.name}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>
                    By {b.createdBy} · {b.startedAt}
                  </div>
                </td>
                <td>
                  <div>{b.source}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>{b.businessLine}</div>
                </td>
                <td className="tabular-nums">
                  {b.processed}/{b.totalFiles} ({b.failed} failed)
                </td>
                <td className="tabular-nums">{b.ingestionPct}%</td>
                <td className="tabular-nums">{b.aiPct}%</td>
                <td className="tabular-nums">{b.qcPct}%</td>
                <td>
                  <span className={`chip ${b.failed > 0 ? 'chip-warning' : 'chip-success'}`}>
                    <span>{b.status}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Batch Drill-Down */}
      {activeBatch && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                Batch Drill-Down: <span className="font-mono">{activeBatch.id}</span> — {activeBatch.name}
              </h2>
              <div style={{ fontSize: 12.5, color: 'var(--color-secondary-text)', marginTop: 2 }}>
                Important: Batch ingestion completion does not bypass QC or Underwriting approval gates.
              </div>
            </div>
            <div className="header-actions">
              {activeBatch.failed > 0 && (
                <button className="btn btn-primary btn-sm" onClick={() => onRetryFailed(activeBatch.id)}>
                  <RefreshCw size={13} />
                  <span>Retry Failed ({activeBatch.failed})</span>
                </button>
              )}
              <button className="btn btn-secondary btn-sm" onClick={() => onToast(`Paused queue for ${activeBatch.id}`)}>
                <PauseCircle size={13} />
                <span>Pause</span>
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => onToast(`Downloaded processing report for ${activeBatch.id}`)}
              >
                <Download size={13} />
                <span>Report</span>
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Filename</th>
                  <th>Mapped Submission</th>
                  <th>Predicted Type</th>
                  <th>Ingestion</th>
                  <th>AI Processing</th>
                  <th>QC Status</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {activeBatch.files.map((f) => (
                  <tr key={f.id}>
                    <td style={{ fontWeight: 600 }}>{f.filename}</td>
                    <td className="font-mono">{f.submissionId}</td>
                    <td>{f.docType}</td>
                    <td>
                      <span
                        className={`chip ${
                          f.ingestion === 'Validated'
                            ? 'chip-success'
                            : f.ingestion === 'Duplicate'
                            ? 'chip-warning'
                            : 'chip-error'
                        }`}
                      >
                        {f.ingestion}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`chip ${
                          f.aiStatus === 'Extracted'
                            ? 'chip-success'
                            : f.aiStatus === 'Low Confidence'
                            ? 'chip-warning'
                            : 'chip-error'
                        }`}
                      >
                        {f.aiStatus}
                      </span>
                    </td>
                    <td>
                      <span className="chip chip-neutral">{f.qcStatus}</span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--color-secondary-text)' }}>
                      {f.errorDetail ?? 'Healthy — preserved original artifact'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showNewModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Create New Batch">
          <div className="modal-card">
            <div style={{ padding: 18, borderBottom: '1px solid var(--color-border)', fontWeight: 700 }}>
              Create New Ingestion Batch
            </div>
            <div style={{ padding: 18, display: 'grid', gap: 12 }}>
              <div>
                <label className="field-label">Batch Name</label>
                <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} />
              </div>
              <div>
                <label className="field-label">Business Line & Mapping Rule</label>
                <select className="select" value={newLine} onChange={(e) => setNewLine(e.target.value)}>
                  <option>Commercial Property</option>
                  <option>General Liability</option>
                  <option>Cyber Liability</option>
                  <option>Commercial Auto</option>
                </select>
              </div>
              <div className="banner banner-info">
                Duplicate SHA-256 detection and parallel OCR extraction enabled automatically.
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
              <button className="btn btn-secondary btn-sm" onClick={() => setShowNewModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  onCreateBatch({
                    id: `BAT-2026-${Math.floor(115 + Math.random() * 50)}`,
                    name: newName,
                    source: 'Portal ZIP Upload',
                    businessLine: newLine,
                    totalFiles: 18,
                    processed: 18,
                    failed: 0,
                    exceptions: 1,
                    ingestionPct: 100,
                    aiPct: 100,
                    qcPct: 45,
                    createdBy: 'Current Operator',
                    startedAt: '2026-12-06 18:35 UTC',
                    status: 'Completed with Exceptions',
                    files: [
                      {
                        id: 'BF-NEW-1',
                        filename: 'Sample_ACORD_125_Packet.pdf',
                        submissionId: 'SUB-2026-4819',
                        docType: 'ACORD 125',
                        ingestion: 'Validated',
                        aiStatus: 'Extracted',
                        qcStatus: 'Pending QC',
                      },
                    ],
                  });
                  setShowNewModal(false);
                }}
              >
                <Play size={13} />
                <span>Start Batch</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
