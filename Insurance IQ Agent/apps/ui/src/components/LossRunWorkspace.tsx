import React, { useState, useRef, useMemo } from 'react';
import {
  Upload,
  Play,
  CheckCircle,
  AlertTriangle,
  Download,
  FileSpreadsheet,
  FileText,
  DollarSign,
  Maximize2,
  Lock,
  Layers,
  Search,
  Filter,
  X,
  ExternalLink,
  Info,
} from 'lucide-react';
import { Document, NormalizedClaim, LossRunAnalytics } from '../types';
import {
  uploadDocument,
  processDocument,
  finalizeDocument,
  getExportUrl,
} from '../api';

interface LossRunWorkspaceProps {
  documents: Document[];
  selectedDoc: Document | null;
  onSelectDocument: (doc: Document) => void;
  onRefreshDocuments: () => Promise<void>;
  claims: NormalizedClaim[];
  analytics: LossRunAnalytics | null;
  hasBlockingFlags: boolean;
  onNavigateToReview: () => void;
  onReloadClaims: () => Promise<void>;
}

export const LossRunWorkspace: React.FC<LossRunWorkspaceProps> = ({
  documents,
  selectedDoc,
  onSelectDocument,
  onRefreshDocuments,
  claims,
  analytics,
  hasBlockingFlags,
  onNavigateToReview,
  onReloadClaims,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedClaimForEvidence, setSelectedClaimForEvidence] = useState<NormalizedClaim | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Open' | 'Closed' | 'FLAGGED'>('ALL');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setErrorMsg(null);
    try {
      const newDoc = await uploadDocument(file);
      await onRefreshDocuments();
      onSelectDocument(newDoc);
    } catch (err: any) {
      setErrorMsg(err.message || 'Upload failed');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleProcess = async () => {
    if (!selectedDoc) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      await processDocument(selectedDoc.id);
      await onRefreshDocuments();
      await onReloadClaims();
    } catch (err: any) {
      setErrorMsg(err.message || 'Processing failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFinalize = async () => {
    if (!selectedDoc) return;
    setIsFinalizing(true);
    setErrorMsg(null);
    try {
      await finalizeDocument(selectedDoc.id);
      await onRefreshDocuments();
    } catch (err: any) {
      setErrorMsg(err.message || 'Finalization blocked');
    } finally {
      setIsFinalizing(false);
    }
  };

  const filteredClaims = useMemo(() => {
    return claims.filter((c) => {
      const matchesSearch =
        c.claim_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.cause.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.line_of_business.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;
      if (statusFilter === 'ALL') return true;
      if (statusFilter === 'FLAGGED') return c.validation_status === 'FLAGGED';
      return c.status === statusFilter;
    });
  }, [claims, searchQuery, statusFilter]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* View Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="page-title flex items-center gap-2.5">
            <FileSpreadsheet className="w-6 h-6 text-indigo-400" />
            <span>Loss Run Intelligence & Document Review</span>
          </h1>
          <p className="page-subtitle">
            Ingest multi-layout commercial loss runs (L1–L6), parse line items, inspect page coordinates, and reconcile financials.
          </p>
        </div>

        {/* Global Action Bar */}
        <div className="flex items-center gap-2.5">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".pdf,.xlsx,.csv"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="btn btn-primary text-xs py-2 px-3.5 flex items-center gap-2"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isUploading ? 'Uploading...' : 'Upload Loss Run'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-xs text-rose-200 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-rose-400 font-bold ml-4">
            Dismiss
          </button>
        </div>
      )}

      {/* 3-Column Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (3 of 12 cols): Ingested Documents List */}
        <div className="lg:col-span-3 space-y-4">
          <div className="glass-panel p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Loss Run Files ({documents.length})
              </h2>
              <span className="text-[10px] text-slate-500 font-mono">PDF / XLSX / CSV</span>
            </div>

            <div className="space-y-2 max-h-[620px] overflow-y-auto pr-1">
              {documents.map((doc) => {
                const isSelected = selectedDoc?.id === doc.id;
                return (
                  <div
                    key={doc.id}
                    onClick={() => onSelectDocument(doc)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all text-xs ${
                      isSelected
                        ? 'bg-indigo-950/40 border-indigo-500/50 shadow-md shadow-indigo-500/10'
                        : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className={`w-4 h-4 shrink-0 ${isSelected ? 'text-indigo-400' : 'text-slate-400'}`} />
                        <span className="font-bold text-white truncate text-xs" title={doc.filename}>
                          {doc.filename}
                        </span>
                      </div>
                      <span
                        className={`badge text-[9px] ${
                          doc.status === 'FINALIZED'
                            ? 'badge-success'
                            : doc.status === 'PROCESSED'
                            ? 'badge-info'
                            : doc.status === 'FLAGGED'
                            ? 'badge-blocking'
                            : 'badge-neutral'
                        }`}
                      >
                        {doc.status}
                      </span>
                    </div>

                    <div className="mt-2 text-[11px] text-slate-400 flex items-center justify-between">
                      <span className="badge badge-neutral text-[8px]">{doc.layout_id || 'L1 Tabular'}</span>
                      <span>{doc.page_count} pg</span>
                    </div>
                  </div>
                );
              })}
              {documents.length === 0 && (
                <div className="text-center py-8 text-slate-500 text-xs">
                  No documents uploaded yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Center Column (9 of 12 cols): Document Actions, Financial Cards, and Claims Table */}
        <div className="lg:col-span-9 space-y-5">
          {selectedDoc ? (
            <>
              {/* Document Overview & Action Bar */}
              <div className="glass-panel p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-white tracking-tight">{selectedDoc.filename}</h2>
                    <span className="badge badge-neutral text-[9px]">ID: {selectedDoc.id}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Layout detected: <span className="text-indigo-300 font-semibold">{selectedDoc.layout_id || 'L1'}</span> • Pages: {selectedDoc.page_count}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedDoc.status === 'UPLOADED' && (
                    <button
                      onClick={handleProcess}
                      disabled={isProcessing}
                      className="btn btn-primary text-xs py-2 px-3 flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isProcessing ? 'Extracting Claims...' : 'Process Document'}</span>
                    </button>
                  )}

                  {selectedDoc.status !== 'FINALIZED' && (
                    <button
                      onClick={handleFinalize}
                      disabled={isFinalizing || hasBlockingFlags}
                      title={hasBlockingFlags ? 'Blocked by unresolved flags (BR-02)' : 'Finalize document package'}
                      className={`btn text-xs py-2 px-3 flex items-center gap-1.5 ${
                        hasBlockingFlags ? 'btn-secondary opacity-60 cursor-not-allowed' : 'btn-success'
                      }`}
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>{isFinalizing ? 'Finalizing...' : 'Finalize Package'}</span>
                    </button>
                  )}

                  {/* Export Buttons */}
                  <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                    <a
                      href={getExportUrl(selectedDoc.id, 'csv')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1.5 rounded hover:bg-slate-800 text-[11px] font-semibold text-slate-300 flex items-center gap-1"
                      title="Export CSV"
                    >
                      <Download className="w-3 h-3 text-slate-400" />
                      CSV
                    </a>
                    <a
                      href={getExportUrl(selectedDoc.id, 'xlsx')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1.5 rounded hover:bg-slate-800 text-[11px] font-semibold text-slate-300 flex items-center gap-1"
                      title="Export Excel"
                    >
                      <Download className="w-3 h-3 text-emerald-400" />
                      Excel
                    </a>
                    <a
                      href={getExportUrl(selectedDoc.id, 'pdf')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1.5 rounded hover:bg-slate-800 text-[11px] font-semibold text-slate-300 flex items-center gap-1"
                      title="Export PDF (Watermarked)"
                    >
                      <Download className="w-3 h-3 text-rose-400" />
                      PDF
                    </a>
                  </div>
                </div>
              </div>

              {/* Financial Metrics Cards (Deterministic Decimal Math BR-01) */}
              {analytics && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="glass-panel p-3.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Total Incurred</span>
                    <div className="text-xl font-bold text-white tracking-tight mt-0.5">
                      ${analytics.total_incurred.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                    <span className="text-[10px] text-indigo-400 font-mono">paid + reserved = incurred</span>
                  </div>

                  <div className="glass-panel p-3.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Paid Losses</span>
                    <div className="text-xl font-bold text-emerald-400 tracking-tight mt-0.5">
                      ${analytics.total_paid.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                    <span className="text-[10px] text-slate-400">{analytics.closed_claims} Closed Claims</span>
                  </div>

                  <div className="glass-panel p-3.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Outstanding Reserves</span>
                    <div className="text-xl font-bold text-amber-400 tracking-tight mt-0.5">
                      ${analytics.total_reserved.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                    <span className="text-[10px] text-slate-400">{analytics.open_claims} Open Reserves</span>
                  </div>

                  <div className="glass-panel p-3.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Large Loss (&gt; $50k)</span>
                    <div className="text-xl font-bold text-rose-400 tracking-tight mt-0.5">
                      {analytics.large_loss_count} Claims
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      ${analytics.large_loss_total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              )}

              {/* Blocking Discrepancy Alert in Loss Run View */}
              {hasBlockingFlags && (
                <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-800/60 flex items-center justify-between text-xs text-rose-200 shadow-md">
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>
                      <strong>Blocking validation discrepancy detected:</strong> Unresolved accounting mismatch (e.g. Paid + Reserve != Reported Incurred). Finalization locked under BR-02.
                    </span>
                  </div>
                  <button
                    onClick={onNavigateToReview}
                    className="btn btn-danger text-xs py-1.5 px-3 shrink-0"
                  >
                    Resolve in Review Queue
                  </button>
                </div>
              )}

              {/* Filter and Search Bar for Claims */}
              <div className="glass-panel p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search claim #, cause, line of business..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    {(['ALL', 'FLAGGED', 'Open', 'Closed'] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => setStatusFilter(st)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                          statusFilter === st
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Normalized Claims Table */}
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th className="text-left">Claim #</th>
                        <th className="text-left">Loss Date</th>
                        <th className="text-left">Cause</th>
                        <th className="text-right">Paid</th>
                        <th className="text-right">Reserved</th>
                        <th className="text-right">Incurred</th>
                        <th className="text-center">Status</th>
                        <th className="text-center">Evidence / Page</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredClaims.map((claim) => {
                        const isFlagged = claim.validation_status === 'FLAGGED';
                        const isSelected = selectedClaimForEvidence?.id === claim.id;

                        return (
                          <tr
                            key={claim.id}
                            onClick={() => setSelectedClaimForEvidence(claim)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'selected' : isFlagged ? 'tr-discrepancy' : ''
                            }`}
                          >
                            <td className="font-bold text-white font-mono flex items-center gap-1.5">
                              {isFlagged && <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                              <span>{claim.claim_number}</span>
                            </td>
                            <td className="text-slate-400">{claim.date_of_loss}</td>
                            <td className="text-slate-300 truncate max-w-[150px]" title={claim.cause}>
                              {claim.cause}
                            </td>
                            <td className="text-right-mono text-emerald-400">
                              ${claim.paid.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="text-right-mono text-amber-400">
                              ${claim.reserved.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="text-right-mono font-bold text-white">
                              ${claim.total_incurred.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="text-center">
                              <span
                                className={`badge text-[9px] ${
                                  claim.status === 'Closed' ? 'badge-neutral' : 'badge-info'
                                }`}
                              >
                                {claim.status}
                              </span>
                            </td>
                            <td className="text-center">
                              <span className="badge badge-neutral text-[9px] font-mono">
                                Pg {claim.source_page}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredClaims.length === 0 && (
                        <tr>
                          <td colSpan={8} className="text-center py-8 text-slate-500 text-xs">
                            {claims.length === 0
                              ? 'No claims extracted yet. Click "Process Document" above to run parser.'
                              : 'No claims matching current search filter.'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="glass-panel p-12 text-center text-slate-500 text-sm">
              Select or upload a loss run from the left panel to inspect claims and evidence coordinates.
            </div>
          )}
        </div>
      </div>

      {/* Slide-Over Detail Drawer for Selected Claim Evidence (BR-05 / BR-04) */}
      {selectedClaimForEvidence && (
        <div className="drawer-backdrop" onClick={() => setSelectedClaimForEvidence(null)}>
          <div className="drawer-panel p-6 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2 font-mono">
                  <span>{selectedClaimForEvidence.claim_number}</span>
                  <span className="badge badge-info text-[9px]">Claim Inspector</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Line of Business: {selectedClaimForEvidence.line_of_business}
                </p>
              </div>
              <button
                onClick={() => setSelectedClaimForEvidence(null)}
                className="p-1 rounded text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Financial Comparison Box */}
            <div className="mt-5 space-y-4 text-xs">
              {Math.abs(selectedClaimForEvidence.paid + selectedClaimForEvidence.reserved - selectedClaimForEvidence.total_incurred) > 0.01 && (
                <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-800/80 text-xs text-rose-200 space-y-1.5 shadow-md">
                  <div className="flex items-center gap-2 font-bold text-rose-400">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Accounting Balance Discrepancy (Rule BR-VAL-01)</span>
                  </div>
                  <p className="text-[11px] text-rose-200/90 leading-relaxed">
                    Reported Incurred (<strong>${selectedClaimForEvidence.total_incurred.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>) differs from Calculated Incurred Paid + Reserve (<strong>${(selectedClaimForEvidence.paid + selectedClaimForEvidence.reserved).toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>).
                    Net Variance: <strong className="font-mono text-white">${Math.abs(selectedClaimForEvidence.total_incurred - (selectedClaimForEvidence.paid + selectedClaimForEvidence.reserved)).toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>.
                  </p>
                  <div className="text-[10px] text-rose-300 font-mono">
                    Gated by Rule BR-02 — requires human resolution in Review Queue before submission finalization.
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5">
                <div className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">
                  Financial Amounts (Deterministic Decimal)
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-400">Paid Loss:</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    ${selectedClaimForEvidence.paid.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-400">Outstanding Reserve:</span>
                  <span className="font-mono text-amber-400 font-bold">
                    ${selectedClaimForEvidence.reserved.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-400">Reported Total Incurred:</span>
                  <span className="font-mono text-white font-bold">
                    ${selectedClaimForEvidence.total_incurred.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 text-slate-400">
                  <span>Calculated (Paid + Reserve):</span>
                  <span className="font-mono font-semibold text-indigo-300">
                    ${(selectedClaimForEvidence.paid + selectedClaimForEvidence.reserved).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>

              {/* Bounding Box & Source Evidence Coordinates (BR-05) */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5">
                <div className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">
                  Source Provenance & Coordinates (BR-05)
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>Source Document Page:</span>
                  <span className="font-mono font-bold text-white">Page {selectedClaimForEvidence.source_page}</span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>Extraction Method:</span>
                  <span className="badge badge-neutral text-[9px] font-mono">
                    {selectedClaimForEvidence.extraction_method}
                  </span>
                </div>
                {selectedClaimForEvidence.source_region && (
                  <div className="pt-2 border-t border-slate-800">
                    <span className="text-slate-400 text-[11px]">PDF Coordinates:</span>
                    <code className="block mt-1 p-2 rounded bg-slate-950 font-mono text-[10px] text-cyan-300">
                      x0: {selectedClaimForEvidence.source_region.x0.toFixed(1)}, y0:{' '}
                      {selectedClaimForEvidence.source_region.y0.toFixed(1)}, x1:{' '}
                      {selectedClaimForEvidence.source_region.x1.toFixed(1)}, y1:{' '}
                      {selectedClaimForEvidence.source_region.y1.toFixed(1)}
                    </code>
                  </div>
                )}
              </div>

              {/* Action Buttons in Drawer */}
              <div className="pt-2 flex items-center gap-2">
                <button
                  onClick={() => {
                    setSelectedClaimForEvidence(null);
                    onNavigateToReview();
                  }}
                  className="w-full btn btn-primary text-xs py-2.5 flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Inspect in Review Queue</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
