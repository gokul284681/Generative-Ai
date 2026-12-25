import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  FileSearch,
  Flag,
  GitCompare,
  RefreshCw,
  RotateCw,
  Send,
  Sparkles,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ConfidenceChip } from '../components/StatusChip';
import type { DocumentItem, ExtractedField, NavId, Submission, UserRole } from '../types/portal';

interface DocumentWorkspaceScreenProps {
  role: UserRole;
  submission: Submission;
  documents: DocumentItem[];
  selectedDocId: string;
  selectedFieldId: string;
  onSelectDoc: (docId: string) => void;
  onSelectField: (fieldId: string) => void;
  onUpdateField: (
    docId: string,
    fieldId: string,
    patch: Partial<ExtractedField>,
    auditNote: string
  ) => void;
  onSendToQC: (subId: string) => void;
  onNavigate: (nav: NavId) => void;
  onToast: (msg: string) => void;
}

export function DocumentWorkspaceScreen({
  role,
  submission,
  documents,
  selectedDocId,
  selectedFieldId,
  onSelectDoc,
  onSelectField,
  onUpdateField,
  onSendToQC,
  onNavigate,
  onToast,
}: DocumentWorkspaceScreenProps) {
  const subDocs = useMemo(() => {
    const matching = documents.filter((d) => d.submissionId === submission.id);
    return matching.length > 0 ? matching : documents;
  }, [documents, submission.id]);

  const activeDoc = subDocs.find((d) => d.id === selectedDocId) ?? subDocs[0];
  const activeField =
    activeDoc?.fields.find((f) => f.id === selectedFieldId) ?? activeDoc?.fields[0];

  const [docSearch, setDocSearch] = useState('');
  const [pageOverride, setPageOverride] = useState<{ fieldId?: string; docId: string; page: number } | null>(null);
  const page =
    pageOverride && pageOverride.docId === activeDoc?.id && pageOverride.fieldId === activeField?.id
      ? pageOverride.page
      : (activeField?.sourcePage ?? 1);
  const setPage = (next: number | ((prev: number) => number)) => {
    if (!activeDoc) return;
    const nextVal = typeof next === 'function' ? next(page) : next;
    setPageOverride({ docId: activeDoc.id, fieldId: activeField?.id, page: nextVal });
  };
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [showOCR, setShowOCR] = useState(false);
  const [compareVersions, setCompareVersions] = useState(false);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState('');
  const [editReason, setEditReason] = useState('');

  // Keyboard shortcuts: J/K (next/prev field), A (accept), E (edit), F (flag), [ / ] (page)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (!activeDoc || !activeField) return;
      const idx = activeDoc.fields.findIndex((f) => f.id === activeField.id);
      if (e.key.toLowerCase() === 'j') {
        const next = activeDoc.fields[(idx + 1) % activeDoc.fields.length];
        onSelectField(next.id);
      } else if (e.key.toLowerCase() === 'k') {
        const prev = activeDoc.fields[(idx - 1 + activeDoc.fields.length) % activeDoc.fields.length];
        onSelectField(prev.id);
      } else if (e.key.toLowerCase() === 'a') {
        onUpdateField(
          activeDoc.id,
          activeField.id,
          { reviewStatus: 'Accepted', reviewer: role, reviewedAt: 'Just now' },
          `Accepted AI extraction (${activeField.confidence}%)`
        );
      } else if (e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setEditingFieldId(activeField.id);
        setDraftValue(activeField.value);
      } else if (e.key.toLowerCase() === 'f') {
        onUpdateField(
          activeDoc.id,
          activeField.id,
          { reviewStatus: 'Exception', reviewer: role, reviewedAt: 'Just now' },
          'Flagged exception via keyboard shortcut'
        );
      } else if (e.key === '[') {
        setPageOverride({ docId: activeDoc.id, fieldId: activeField.id, page: Math.max(1, page - 1) });
      } else if (e.key === ']') {
        setPageOverride({
          docId: activeDoc.id,
          fieldId: activeField.id,
          page: Math.min(activeDoc.pageCount, page + 1),
        });
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeDoc, activeField, page, role, onSelectField, onUpdateField]);

  if (!activeDoc) return null;

  const filteredDocs = subDocs.filter(
    (d) =>
      !docSearch.trim() ||
      d.filename.toLowerCase().includes(docSearch.toLowerCase()) ||
      d.docType.toLowerCase().includes(docSearch.toLowerCase())
  );

  const docIndex = subDocs.findIndex((d) => d.id === activeDoc.id);
  const pageOcrLines = activeDoc.ocrTextLines.filter((l) => l.page === page);

  const canDownload = role !== 'Document Processor';

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumbs">
            <span>Processing</span>
            <span>/</span>
            <span className="font-mono">{submission.id}</span>
            <span>/</span>
            <span>Document Processing Workspace</span>
          </div>
          <h1 className="page-title">Document Processing & Evidence Verification</h1>
          <p className="page-subtitle">
            {submission.insuredName} · {submission.businessLine} · Shortcuts: <code>J/K</code> navigate,{' '}
            <code>A</code> accept, <code>E</code> edit, <code>F</code> flag
          </p>
        </div>

        <div className="header-actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onToast(`Re-queued ${activeDoc.filename} through OCR & ExtractionNet v4.2`)}
          >
            <RefreshCw size={14} />
            <span>Reprocess AI</span>
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('ai-exceptions')}
          >
            <Flag size={14} />
            <span>Exception Queue</span>
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => onSendToQC(submission.id)}
          >
            <Send size={14} />
            <span>Send to QC Review</span>
          </button>
        </div>
      </div>

      {/* Three-Panel Workspace: 22% Left | 53% Centre | 25% Right */}
      <div className="doc-workspace">
        {/* LEFT PANEL (22%) — Document Navigation */}
        <section className="doc-panel" aria-label="Document Navigation">
          <div className="doc-panel-header">
            <strong style={{ fontSize: 13 }}>Submission Documents ({subDocs.length})</strong>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                className="icon-btn"
                style={{ width: 26, height: 26 }}
                disabled={docIndex <= 0}
                onClick={() => onSelectDoc(subDocs[docIndex - 1].id)}
                aria-label="Previous document"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                className="icon-btn"
                style={{ width: 26, height: 26 }}
                disabled={docIndex >= subDocs.length - 1}
                onClick={() => onSelectDoc(subDocs[docIndex + 1].id)}
                aria-label="Next document"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <div className="doc-panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="card card-compact" style={{ background: 'var(--color-app-bg)' }}>
              <div className="font-mono" style={{ fontSize: 11.5, fontWeight: 700 }}>
                {submission.id}
              </div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{submission.insuredName}</div>
              <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>
                Avg AI Conf: <strong className="tabular-nums">{submission.aiConfidenceAvg}%</strong>
              </div>
            </div>

            <input
              className="input input-sm"
              placeholder="Search documents..."
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              aria-label="Search within submission documents"
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredDocs.map((doc) => {
                const isSelected = doc.id === activeDoc.id;
                return (
                  <button
                    key={doc.id}
                    onClick={() => {
                      onSelectDoc(doc.id);
                      setPageOverride(null);
                      if (doc.fields[0]) onSelectField(doc.fields[0].id);
                    }}
                    style={{
                      textAlign: 'left',
                      padding: 10,
                      borderRadius: 'var(--radius-md)',
                      border: `1px solid ${isSelected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                      background: isSelected ? 'var(--color-primary-subtle)' : 'var(--color-surface)',
                      cursor: 'pointer',
                      display: 'grid',
                      gap: 5,
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: 12.5, wordBreak: 'break-word' }}>{doc.filename}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>
                      {doc.docType} · {doc.pageCount}p
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                      <ConfidenceChip score={doc.classificationConfidence} />
                      <span
                        className={`chip ${
                          doc.processingStatus === 'Completed'
                            ? 'chip-success'
                            : doc.processingStatus === 'Exception'
                            ? 'chip-error'
                            : 'chip-warning'
                        }`}
                      >
                        {doc.processingStatus}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* CENTRE PANEL (53%) — Document Viewer + Evidence Overlay */}
        <section className="doc-panel" aria-label="Document Viewer">
          <div className="doc-panel-header" style={{ flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 600 }}>
                Page {page} / {activeDoc.pageCount}
              </span>
              <button
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                disabled={page >= activeDoc.pageCount}
                onClick={() => setPage((p) => p + 1)}
                aria-label="Next page"
              >
                <ChevronRight size={14} />
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <button
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                onClick={() => setZoom((z) => Math.max(75, z - 10))}
                aria-label="Zoom out"
              >
                <ZoomOut size={14} />
              </button>
              <span className="tabular-nums" style={{ fontSize: 12, fontWeight: 600 }}>
                {zoom}%
              </span>
              <button
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                onClick={() => setZoom((z) => Math.min(140, z + 10))}
                aria-label="Zoom in"
              >
                <ZoomIn size={14} />
              </button>
              <button
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                onClick={() => setRotation((r) => (r + 90) % 360)}
                aria-label="Rotate page"
              >
                <RotateCw size={14} />
              </button>
              <button
                className={`btn btn-sm ${showOCR ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setShowOCR((s) => !s)}
              >
                <Eye size={13} />
                <span>OCR Overlay</span>
              </button>
              <button
                className={`btn btn-sm ${compareVersions ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setCompareVersions((c) => !c)}
              >
                <GitCompare size={13} />
                <span>Compare {activeDoc.version}</span>
              </button>
              <button
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                disabled={!canDownload}
                title={canDownload ? 'Download original' : 'Download restricted for Processor role'}
                aria-label="Download document"
                onClick={() => onToast(`Audit-logged download started for ${activeDoc.filename}`)}
              >
                <Download size={14} />
              </button>
            </div>
          </div>

          {compareVersions && (
            <div className="banner banner-info" style={{ borderRadius: 0, borderLeft: 'none', borderRight: 'none' }}>
              <span>
                <strong>Version Diff ({activeDoc.version} vs v1.0):</strong> Broker updated Named Insured DBA and added Page 3 loss-history margin note on 2026-12-05.
              </span>
            </div>
          )}

          <div className="doc-canvas-wrap">
            <div
              className="doc-paper"
              style={{
                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
              }}
            >
              {/* Simulated Commercial Insurance Form Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderBottom: '2px solid #1c2235',
                  paddingBottom: 10,
                  marginBottom: 16,
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: '0.02em' }}>
                    {activeDoc.docType.toUpperCase()}
                  </div>
                  <div style={{ fontSize: 11, color: '#5b657e' }}>
                    {activeDoc.filename} · Version {activeDoc.version} · Page {page} of {activeDoc.pageCount}
                  </div>
                </div>
                <div style={{ fontSize: 11, textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                  SUB: {submission.id}
                  <br />
                  OCR ENGINE: v4.2
                </div>
              </div>

              {/* Rendered Page Content + Clickable Evidence Bounding Boxes */}
              <div style={{ display: 'grid', gap: 14, fontSize: 12.5, lineHeight: '19px', position: 'relative', minHeight: 460 }}>
                {pageOcrLines.map((line, i) => {
                  const linkedField = activeDoc.fields.find((f) => f.id === line.highlightId);
                  const isHighlighted = linkedField && activeField?.id === linkedField.id;
                  const isException = linkedField?.reviewStatus === 'Exception';
                  return (
                    <div
                      key={i}
                      onClick={() => linkedField && onSelectField(linkedField.id)}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 5,
                        cursor: linkedField ? 'pointer' : 'default',
                        border: isHighlighted
                          ? '2px solid #555ED6'
                          : isException
                          ? '1.5px dashed #CF4545'
                          : '1px solid #e4e8f1',
                        background: isHighlighted
                          ? 'rgba(85, 94, 214, 0.12)'
                          : isException
                          ? 'rgba(207, 69, 69, 0.08)'
                          : '#fafbfe',
                      }}
                    >
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>{line.text}</div>
                      {showOCR && linkedField && (
                        <div style={{ marginTop: 4, fontSize: 10.5, color: '#444cc0', fontWeight: 700 }}>
                          [OCR Token: {linkedField.fieldName} · Conf {linkedField.confidence}% · BBox {linkedField.bbox.x}%,{linkedField.bbox.y}%]
                        </div>
                      )}
                    </div>
                  );
                })}

                {activeField && activeField.sourcePage === page && (
                  <div
                    style={{
                      marginTop: 'auto',
                      padding: 12,
                      borderRadius: 6,
                      background: '#eef0fc',
                      border: '1px solid #555ed6',
                      fontSize: 12,
                    }}
                  >
                    <strong style={{ color: '#20243A' }}>Active Evidence Snippet ({activeField.fieldName}):</strong>
                    <div className="font-mono" style={{ marginTop: 4, color: '#20243A' }}>
                      “{activeField.snippet}”
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL (25%) — Classification & Extracted Fields */}
        <section className="doc-panel" aria-label="AI Classification and Extracted Fields">
          <div className="doc-panel-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={15} color="var(--color-primary)" />
              <strong style={{ fontSize: 13 }}>AI Extraction & Evidence</strong>
            </div>
            <span className="font-mono" style={{ fontSize: 11, color: 'var(--color-secondary-text)' }}>
              Model v4.2
            </span>
          </div>

          <div className="doc-panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Classification Transparency */}
            <div className="card card-compact" style={{ background: 'var(--color-app-bg)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-secondary-text)' }}>
                PREDICTED CLASSIFICATION
              </div>
              <div style={{ fontWeight: 700, fontSize: 13.5, marginTop: 2 }}>{activeDoc.docType}</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
                <ConfidenceChip score={activeDoc.classificationConfidence} />
                <span style={{ fontSize: 11.5, color: 'var(--color-secondary-text)' }}>{activeDoc.source}</span>
              </div>
              {activeDoc.alternativeTypes.length > 0 && (
                <div style={{ marginTop: 8, fontSize: 11.5, color: 'var(--color-secondary-text)' }}>
                  Alternatives:{' '}
                  {activeDoc.alternativeTypes.map((a) => `${a.label} (${a.confidence}%)`).join(' · ')}
                </div>
              )}
            </div>

            <div className="banner banner-warning" style={{ padding: 9, fontSize: 11.5 }}>
              <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>High confidence is never proof of correctness. Verify critical fields against source page.</span>
            </div>

            {/* Extracted Fields List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeDoc.fields.map((field) => {
                const isSelected = activeField?.id === field.id;
                const isEditing = editingFieldId === field.id;
                const wasCorrected = field.value !== field.aiOriginalValue;

                return (
                  <div
                    key={field.id}
                    onClick={() => {
                      onSelectField(field.id);
                      setPageOverride(null);
                    }}
                    style={{
                      padding: 10,
                      borderRadius: 'var(--radius-md)',
                      border: `1.5px solid ${
                        isSelected
                          ? 'var(--color-primary)'
                          : field.reviewStatus === 'Exception'
                          ? 'var(--color-error)'
                          : 'var(--color-border)'
                      }`,
                      background: isSelected ? 'var(--color-primary-subtle)' : 'var(--color-surface)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 12, fontWeight: 700 }}>
                        {field.fieldName}
                        {field.critical && (
                          <span style={{ color: 'var(--color-error)', marginLeft: 4 }} title="Critical field">
                            *
                          </span>
                        )}
                      </span>
                      <ConfidenceChip score={field.confidence} verified={field.reviewStatus === 'Accepted'} />
                    </div>

                    {isEditing ? (
                      <div style={{ marginTop: 8, display: 'grid', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                        <input
                          autoFocus
                          className="input input-sm"
                          value={draftValue}
                          onChange={(e) => setDraftValue(e.target.value)}
                          aria-label={`Edit ${field.fieldName}`}
                        />
                        <input
                          className="input input-sm"
                          placeholder="Correction reason (required for audit)..."
                          value={editReason}
                          onChange={(e) => setEditReason(e.target.value)}
                        />
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              onUpdateField(
                                activeDoc.id,
                                field.id,
                                {
                                  value: draftValue,
                                  reviewStatus: 'Corrected',
                                  reviewer: role,
                                  reviewedAt: 'Just now',
                                  editReason: editReason || 'Verified against source document',
                                },
                                `Corrected "${field.fieldName}" from "${field.aiOriginalValue}" to "${draftValue}"`
                              );
                              setEditingFieldId(null);
                              setEditReason('');
                            }}
                          >
                            Save Correction
                          </button>
                          <button className="btn btn-secondary btn-sm" onClick={() => setEditingFieldId(null)}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ marginTop: 5, fontSize: 13.5, fontWeight: 600 }}>{field.value}</div>
                    )}

                    {wasCorrected && (
                      <div style={{ fontSize: 11, color: 'var(--color-warning)', marginTop: 3 }}>
                        Original AI: <span className="font-mono">{field.aiOriginalValue}</span>
                      </div>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: 7,
                        fontSize: 11,
                        color: 'var(--color-secondary-text)',
                      }}
                    >
                      <span>
                        <FileSearch size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                        Page {field.sourcePage} · {field.reviewStatus}
                      </span>
                      <div style={{ display: 'flex', gap: 4 }} onClick={(e) => e.stopPropagation()}>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ minHeight: 24, padding: '2px 7px', fontSize: 11 }}
                          title="Accept (A)"
                          onClick={() =>
                            onUpdateField(
                              activeDoc.id,
                              field.id,
                              { reviewStatus: 'Accepted', reviewer: role, reviewedAt: 'Just now' },
                              `Accepted ${field.fieldName}`
                            )
                          }
                        >
                          <Check size={12} />
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ minHeight: 24, padding: '2px 7px', fontSize: 11 }}
                          title="Edit (E)"
                          onClick={() => {
                            setEditingFieldId(field.id);
                            setDraftValue(field.value);
                          }}
                        >
                          <Edit3 size={12} />
                        </button>
                        {wasCorrected && (
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ minHeight: 24, padding: '2px 7px', fontSize: 11 }}
                            title="Undo to AI value"
                            onClick={() =>
                              onUpdateField(
                                activeDoc.id,
                                field.id,
                                { value: field.aiOriginalValue, reviewStatus: 'Pending' },
                                `Reverted ${field.fieldName} to original AI value`
                              )
                            }
                          >
                            <Undo2 size={12} />
                          </button>
                        )}
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ minHeight: 24, padding: '2px 7px', fontSize: 11 }}
                          title="Flag Exception (F)"
                          onClick={() =>
                            onUpdateField(
                              activeDoc.id,
                              field.id,
                              { reviewStatus: 'Exception', reviewer: role, reviewedAt: 'Just now' },
                              `Flagged exception on ${field.fieldName}`
                            )
                          }
                        >
                          <Flag size={12} color="var(--color-error)" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
