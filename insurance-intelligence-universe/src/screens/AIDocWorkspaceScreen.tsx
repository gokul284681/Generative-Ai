import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  FileText,
  Search,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';
import { WORKSPACE_DOCUMENTS } from '../data/mockUniverse';
import type { ExtractedField } from '../types/iiu';

export const AIDocWorkspaceScreen: React.FC = () => {
  const { extractedFields, updateField, notify, reducedMotion } = useUniverse();

  const [selectedDocId, setSelectedDocId] = useState(WORKSPACE_DOCUMENTS[0].id);
  const [selectedFieldId, setSelectedFieldId] = useState<string>(extractedFields[4]?.id ?? 'F-5');
  const [docSearch, setDocSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Needs Review' | 'Conflict' | 'Verified'>('All');
  const [pageNumber, setPageNumber] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [compareMode, setCompareMode] = useState(false);

  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [reasonCode, setReasonCode] = useState('Carrier Loss Run Overrides ACORD Summary');

  const activeDoc =
    WORKSPACE_DOCUMENTS.find((d) => d.id === selectedDocId) ?? WORKSPACE_DOCUMENTS[0];

  const selectedField =
    extractedFields.find((f) => f.id === selectedFieldId) ?? extractedFields[0];

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return WORKSPACE_DOCUMENTS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q),
    );
  }, [docSearch]);

  const filteredFields = useMemo(() => {
    if (statusFilter === 'All') return extractedFields;
    return extractedFields.filter((f) => f.status === statusFilter);
  }, [extractedFields, statusFilter]);

  const currentPageObj =
    activeDoc.pageContent.find((p) => p.page === pageNumber) ?? activeDoc.pageContent[0];

  const handleSelectField = (field: ExtractedField) => {
    setSelectedFieldId(field.id);
    setSelectedDocId(field.sourceDocId);
    setPageNumber(field.pageNumber);
  };

  const handleAcceptField = (field: ExtractedField) => {
    updateField(
      field.id,
      { status: 'Verified' },
      {
        xp: 15,
        action: `Verified ${field.label} against evidence`,
        evidenceRef: `${field.sourceDocName} p.${field.pageNumber}`,
        category: 'Accuracy',
      },
    );
  };

  const handleFlagField = (field: ExtractedField) => {
    updateField(field.id, { status: 'Conflict' });
    notify(`Flagged ${field.label} for QC & Exception review.`, 'warning');
  };

  const startEditing = (field: ExtractedField) => {
    setEditingFieldId(field.id);
    setEditValue(field.value);
  };

  const saveEdit = (field: ExtractedField) => {
    if (!editValue.trim()) {
      notify('Corrected value cannot be empty.', 'warning');
      return;
    }
    updateField(
      field.id,
      { value: editValue.trim(), status: 'Corrected', reasonCode },
      {
        xp: 25,
        action: `Corrected ${field.label} with evidence citation`,
        evidenceRef: `${field.sourceDocName} p.${field.pageNumber} (${reasonCode})`,
        category: 'Accuracy',
      },
    );
    setEditingFieldId(null);
  };

  return (
    <div className="space-y-4 max-w-[1520px] mx-auto">
      {/* Operational Header */}
      <div className="bento-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono-code text-xs font-bold text-blue-600 dark:text-cyan-400">
              SUB-2026-8841
            </span>
            <h1 className="text-base sm:text-lg font-display font-extrabold text-[var(--text-primary)]">
              AI Document Processing Workspace — Meridian Cold Chain Logistics LLC
            </h1>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Clean operational 3-panel layout with bounding-box evidence pins and cross-document comparison
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCompareMode((c) => !c)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border transition-colors ${
              compareMode
                ? 'border-purple-500 bg-purple-600 text-white'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-purple-500/40'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{compareMode ? 'Exit Cross-Doc Compare' : 'Cross-Doc Compare'}</span>
          </button>
        </div>
      </div>

      {/* Three-Panel Operational Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT PANEL: Document List & Classification */}
        <section
          aria-label="Submission Documents"
          className="lg:col-span-3 bento-card p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-display font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Documents ({filteredDocs.length})
            </h2>
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              AI Classified
            </span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--text-muted)]" />
            <input
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              placeholder="Filter documents..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            {filteredDocs.map((doc) => {
              const active = doc.id === activeDoc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    setSelectedDocId(doc.id);
                    setPageNumber(1);
                  }}
                  className={`w-full rounded-2xl border p-3 text-left transition-all ${
                    active
                      ? 'border-blue-500 bg-blue-500/10 shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 hover:border-blue-500/35'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 shrink-0 text-blue-600 dark:text-cyan-400" />
                      <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {doc.name}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-700 dark:text-purple-300 font-semibold">
                      {doc.category}
                    </span>
                    <span className="font-mono-code text-[var(--text-muted)]">
                      {doc.classificationConfidence}% • {doc.pages}p
                    </span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-[var(--text-secondary)] line-clamp-2">
                    {doc.summary}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* CENTRE PANEL: Crisp PDF Viewer with Evidence Highlighting */}
        <section
          aria-label="Document Viewer"
          className="lg:col-span-5 bento-card p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
            <div className="text-xs font-bold text-[var(--text-primary)] truncate">
              {activeDoc.name}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous page"
                disabled={pageNumber <= 1}
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-mono-code px-2">
                Page {pageNumber}/{activeDoc.pages}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={pageNumber >= activeDoc.pages}
                onClick={() => setPageNumber((p) => Math.min(activeDoc.pages, p + 1))}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <span className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(75, z - 15))}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)]"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-mono-code w-10 text-center">{zoom}%</span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(130, z + 15))}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)]"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Document Canvas */}
          <div className="rounded-2xl border border-[var(--border-strong)] bg-white dark:bg-slate-950 p-5 min-h-[420px] relative overflow-auto shadow-inner">
            <div
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top left' }}
              className="transition-transform duration-200 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                <span className="text-[11px] font-mono-code font-bold text-blue-700 dark:text-cyan-400">
                  {currentPageObj.heading}
                </span>
                <span className="text-[10px] font-mono-code text-slate-400">OCR LAYER • VERIFIED</span>
              </div>

              <div className="space-y-3 relative">
                {currentPageObj.lines.map((line, index) => {
                  const isEvidenceMatch =
                    selectedField &&
                    selectedField.sourceDocId === activeDoc.id &&
                    selectedField.pageNumber === pageNumber &&
                    ((index === 0 && selectedField.bbox.y < 30) ||
                      (index === 2 && selectedField.bbox.y >= 40));

                  return (
                    <motion.div
                      key={line}
                      animate={
                        isEvidenceMatch && !reducedMotion
                          ? { scale: [1, 1.01, 1] }
                          : {}
                      }
                      transition={{ duration: 0.4 }}
                      className={`rounded-xl px-3 py-2.5 text-xs font-mono-code leading-relaxed transition-all ${
                        isEvidenceMatch
                          ? 'bg-purple-500/15 border-2 border-purple-500 text-slate-900 dark:text-white shadow-[0_0_20px_rgba(109,40,217,0.22)]'
                          : 'bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {isEvidenceMatch && (
                        <div className="mb-1 inline-flex items-center gap-1 rounded bg-purple-600 px-1.5 py-0.5 text-[10px] font-sans font-bold text-white">
                          <Sparkles className="w-2.5 h-2.5" /> Evidence Pin: {selectedField.label}
                        </div>
                      )}
                      <div>{line}</div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Optional Cross-Document Comparison Strip */}
          {compareMode && (
            <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4" />
                <span>Cross-Document Variance Detected: ACORD 125 vs. Carrier Loss Run</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-[var(--bg-surface)] p-2.5 border border-[var(--border-subtle)]">
                  <div className="text-[10px] font-semibold text-[var(--text-muted)]">ACORD 125 p.2</div>
                  <div className="font-bold text-[var(--text-primary)] mt-0.5">5-Yr Incurred: $118,000</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] p-2.5 border border-amber-500/40">
                  <div className="text-[10px] font-semibold text-[var(--text-muted)]">Harborline Loss Run p.2</div>
                  <div className="font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                    5-Yr Incurred: $142,500 (+$24.5k)
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT PANEL: Extracted Fields, Confidence, Explanations & Controls */}
        <section
          aria-label="Extracted Fields and Validation"
          className="lg:col-span-4 bento-card p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-display font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Extracted Fields ({filteredFields.length})
            </h2>
            <select
              aria-label="Filter fields by validation status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-semibold"
            >
              <option value="All">All Fields</option>
              <option value="Conflict">Conflicts</option>
              <option value="Needs Review">Needs Review</option>
              <option value="Verified">Verified</option>
            </select>
          </div>

          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {filteredFields.map((field) => {
              const isSelected = field.id === selectedField.id;
              const isEditing = editingFieldId === field.id;
              return (
                <div
                  key={field.id}
                  onClick={() => handleSelectField(field)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleSelectField(field)}
                  className={`rounded-2xl border p-3.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-purple-500 bg-purple-500/5 shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 hover:border-blue-500/35'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                        {field.section}
                      </span>
                      <div className="text-xs font-bold text-[var(--text-primary)]">{field.label}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        field.status === 'Verified' || field.status === 'Corrected'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : field.status === 'Conflict'
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {field.status}
                    </span>
                  </div>

                  {isEditing ? (
                    <div className="mt-2 space-y-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        aria-label={`Edit ${field.label}`}
                        className="w-full rounded-lg border border-blue-500 bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold"
                      />
                      <select
                        value={reasonCode}
                        onChange={(e) => setReasonCode(e.target.value)}
                        aria-label="Correction reason code"
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px]"
                      >
                        <option>Carrier Loss Run Overrides ACORD Summary</option>
                        <option>OCR Misread Digit / Currency</option>
                        <option>Updated Endorsement Schedule</option>
                      </select>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => saveEdit(field)}
                          className="rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white"
                        >
                          Save Correction (+25 XP)
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingFieldId(null)}
                          className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-1.5 text-sm font-display font-bold text-[var(--text-primary)]">
                      {field.value}
                    </div>
                  )}

                  {/* Confidence + Evidence Reference */}
                  <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span className="truncate">
                      {field.sourceDocName} • p.{field.pageNumber}
                    </span>
                    <span className="font-mono-code font-semibold shrink-0 ml-2">
                      AI {field.confidence}%
                    </span>
                  </div>

                  {/* AI Explanation when selected */}
                  {isSelected && (
                    <div className="mt-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 p-2.5 text-[11px] text-[var(--text-secondary)]">
                      <span className="font-bold text-purple-700 dark:text-purple-300">Aria Note: </span>
                      {field.aiExplanation}
                    </div>
                  )}

                  {/* Action Controls */}
                  {!isEditing && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleAcceptField(field)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25"
                      >
                        <Check className="w-3 h-3" /> Accept Evidence (+15 XP)
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditing(field)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-500/15 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:text-cyan-300 hover:bg-blue-500/25"
                      >
                        <Edit3 className="w-3 h-3" /> Correct
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFlagField(field)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/25"
                      >
                        <X className="w-3 h-3" /> Flag
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
