import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  Eye,
  FileWarning,
  Pause,
  Play,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { ThreeProcessingCore } from '../components/3d/ThreeProcessingCore';
import { ThreeUploadCloud } from '../components/3d/ThreeUploadCloud';
import { ProgressRing3D } from '../components/ui/GamificationUI';
import { useUniverse } from '../context/UniverseContext';
import { PIPELINE_STAGES } from '../data/mockUniverse';
import type { BatchDocument, PipelineStage } from '../types/iiu';

export const BatchCommandScreen: React.FC = () => {
  const {
    batches,
    setBatches,
    reducedMotion,
    setActiveScreen,
    awardXP,
    soundNotify,
    notify,
  } = useUniverse();

  const [selectedBatchId, setSelectedBatchId] = useState(batches[0]?.id ?? 'BATCH-904');
  const [engineRunning, setEngineRunning] = useState(true);
  const [stageFilter, setStageFilter] = useState<PipelineStage | 'All'>('All');
  const [uploadDrawerOpen, setUploadDrawerOpen] = useState(false);

  const activeBatch = batches.find((b) => b.id === selectedBatchId) ?? batches[0];

  const totalFilesAll = batches.reduce((acc, b) => acc + b.totalFiles, 0);
  const completedAll = batches.reduce((acc, b) => acc + b.completedFiles, 0);
  const processingAll = batches.reduce((acc, b) => acc + b.processingFiles, 0);
  const failedAll = batches.reduce((acc, b) => acc + b.failedFiles, 0);
  const reviewAll = batches.reduce((acc, b) => acc + b.reviewFiles, 0);
  const exceptionsAll = batches.reduce((acc, b) => acc + b.exceptionCount, 0);
  const batchProgressPct = activeBatch
    ? Math.round((activeBatch.completedFiles / Math.max(1, activeBatch.totalFiles)) * 100)
    : 0;

  const advancePipelineTick = () => {
    if (!activeBatch) return;
    let advancedCount = 0;
    setBatches((prev) =>
      prev.map((batch) => {
        if (batch.id !== activeBatch.id) return batch;
        const nextDocs = batch.documents.map((doc) => {
          if (doc.status !== 'Processing') return doc;
          const idx = PIPELINE_STAGES.indexOf(doc.stage);
          if (idx < PIPELINE_STAGES.length - 1) {
            advancedCount += 1;
            const nextStage = PIPELINE_STAGES[idx + 1];
            const isComplete = nextStage === 'Completion';
            return {
              ...doc,
              stage: nextStage,
              status: isComplete ? ('Verified' as const) : ('Processing' as const),
              confidence: Math.min(99.5, Number((doc.confidence + 1.2).toFixed(1))),
            };
          }
          return doc;
        });
        const completedFiles = nextDocs.filter((d) => d.status === 'Verified').length;
        const processingFiles = nextDocs.filter((d) => d.status === 'Processing').length;
        return {
          ...batch,
          documents: nextDocs,
          completedFiles,
          processingFiles,
        };
      }),
    );

    if (advancedCount > 0) {
      soundNotify('complete');
      notify(`Advanced ${advancedCount} active document(s) along AI pipeline.`, 'info');
    } else {
      notify('All in-flight documents have reached Verification or Review gates.', 'info');
    }
  };

  const handleBulkDropSimulate = () => {
    const newDoc: BatchDocument = {
      id: `BD-${Math.floor(300 + Math.random() * 600)}`,
      fileName: `Meridian_Supplemental_Boiler_${Math.floor(10 + Math.random() * 89)}.pdf`,
      submissionId: 'SUB-2026-8841',
      category: 'Supplemental',
      stage: 'Classification',
      status: 'Processing',
      confidence: 92.4,
      pages: 4,
      durationSec: 1.8,
    };
    setBatches((prev) =>
      prev.map((b) =>
        b.id === activeBatch.id
          ? {
              ...b,
              totalFiles: b.totalFiles + 1,
              processingFiles: b.processingFiles + 1,
              documents: [newDoc, ...b.documents],
            }
          : b,
      ),
    );
    soundNotify('upload');
    awardXP(20, `Ingested ${newDoc.fileName} into ${activeBatch.id}`, activeBatch.id, 'SLA');
    setUploadDrawerOpen(false);
  };

  const filteredDocs =
    stageFilter === 'All'
      ? activeBatch?.documents ?? []
      : (activeBatch?.documents ?? []).filter((d) => d.stage === stageFilter);

  const stageCounts = PIPELINE_STAGES.map((stage) => ({
    stage,
    count: (activeBatch?.documents ?? []).filter((d) => d.stage === stage).length,
  }));

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto">
      {/* Header + 3D AI Core */}
      <div className="bento-card p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
              <Zap className="w-3.5 h-3.5" /> Real-Time Pipeline Command
            </span>
            <select
              aria-label="Select batch job"
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.id} — {b.name}
                </option>
              ))}
            </select>
          </div>

          <h1 className="text-xl sm:text-2xl font-display font-extrabold text-[var(--text-primary)]">
            Batch Processing Command Centre
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Independent per-document state machine across classification, OCR, extraction, validation, and QC.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={advancePipelineTick}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/20 hover:brightness-110"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Advance Processing Tick</span>
            </button>

            <button
              type="button"
              onClick={() => setEngineRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
            >
              {engineRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{engineRunning ? 'Pause 3D Engine' : 'Resume 3D Engine'}</span>
            </button>

            <button
              type="button"
              onClick={() => setUploadDrawerOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-purple-500/10 px-3.5 py-2 text-xs font-semibold text-purple-700 dark:text-purple-300"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>Quick Bulk Drop</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <ThreeProcessingCore active={engineRunning} reducedMotion={reducedMotion} height={175} />
          </div>
          <ProgressRing3D
            value={batchProgressPct}
            size={92}
            label="Batch Done"
            sublabel={`${activeBatch?.speedDocsPerMin ?? 42} docs/m`}
            color="cyan"
          />
        </div>
      </div>

      {/* Collapsible 3D Quick Upload Dropzone */}
      {uploadDrawerOpen && (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bento-card p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center border-blue-500/35"
        >
          <div className="md:col-span-4">
            <ThreeUploadCloud
              stackCount={activeBatch?.totalFiles ?? 8}
              uploading={engineRunning}
              reducedMotion={reducedMotion}
            />
          </div>
          <div className="md:col-span-8 space-y-3">
            <h2 className="text-base font-display font-bold text-[var(--text-primary)]">
              Add Commercial Documents to {activeBatch?.id}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Files are SHA-256 hashed for duplicate detection, automatically classified, and routed through the 7-stage pipeline.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleBulkDropSimulate}
                className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow"
              >
                Simulate Encrypted PDF Drop (+1 Doc)
              </button>
              <button
                type="button"
                onClick={() => setActiveScreen('upload_centre')}
                className="rounded-xl border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                Open Full 3D Upload Centre
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* 8 Batch Telemetry Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        {[
          { label: 'Total Batches', value: batches.length, tone: 'text-[var(--text-primary)]' },
          { label: 'Total Files', value: totalFilesAll, tone: 'text-blue-600 dark:text-blue-400' },
          { label: 'Processing', value: processingAll, tone: 'text-cyan-600 dark:text-cyan-400' },
          { label: 'Completed', value: completedAll, tone: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Needs Review', value: reviewAll, tone: 'text-amber-600 dark:text-amber-400' },
          { label: 'Failed Files', value: failedAll, tone: 'text-rose-600 dark:text-rose-400' },
          { label: 'Exceptions', value: exceptionsAll, tone: 'text-purple-600 dark:text-purple-400' },
          { label: 'Speed', value: `${activeBatch?.speedDocsPerMin ?? 42}/m`, tone: 'text-emerald-600 dark:text-emerald-400' },
        ].map((stat) => (
          <div key={stat.label} className="bento-card p-3.5 text-center">
            <div className="text-[11px] font-medium text-[var(--text-muted)]">{stat.label}</div>
            <div className={`mt-1 text-xl font-display font-extrabold ${stat.tone}`}>{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Animated 7-Stage Pipeline Visualizer */}
      <section className="bento-card p-5 overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-display font-bold text-[var(--text-primary)]">
            7-Stage Intelligent Processing Pipeline (Click stage to filter)
          </h2>
          {stageFilter !== 'All' && (
            <button
              type="button"
              onClick={() => setStageFilter('All')}
              className="text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline"
            >
              Show All Stages
            </button>
          )}
        </div>

        <div className="min-w-[760px] grid grid-cols-7 gap-2 items-center relative">
          {stageCounts.map(({ stage, count }, idx) => {
            const isSelected = stageFilter === stage;
            return (
              <div key={stage} className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => setStageFilter(isSelected ? 'All' : stage)}
                  className={`w-full rounded-2xl border p-3 text-left transition-all ${
                    isSelected
                      ? 'border-blue-500 bg-blue-600/15 shadow-md'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 hover:border-cyan-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono-code text-[var(--text-muted)]">0{idx + 1}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        count > 0
                          ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                          : 'bg-slate-500/10 text-[var(--text-muted)]'
                      }`}
                    >
                      {count}
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs font-display font-bold text-[var(--text-primary)] truncate">
                    {stage}
                  </div>
                </button>
                {idx < stageCounts.length - 1 && (
                  <svg className="w-4 h-4 shrink-0 -mx-1 z-10 text-cyan-500" viewBox="0 0 24 16" aria-hidden="true">
                    <line
                      x1="0"
                      y1="8"
                      x2="24"
                      y2="8"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      className={engineRunning && !reducedMotion ? 'animate-flow-dash' : ''}
                    />
                  </svg>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Independent Per-Document State Table */}
      <section className="bento-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-display font-bold text-[var(--text-primary)]">
            Independent Document Execution States ({filteredDocs.length})
          </h2>
          <span className="text-xs text-[var(--text-muted)]">Batch: {activeBatch?.id}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-2.5 px-3 font-semibold">Document</th>
                <th className="py-2.5 px-3 font-semibold">Submission</th>
                <th className="py-2.5 px-3 font-semibold">Category</th>
                <th className="py-2.5 px-3 font-semibold">Pipeline Stage</th>
                <th className="py-2.5 px-3 font-semibold">Confidence</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-blue-500/5 transition-colors">
                  <td className="py-3 px-3">
                    <div className="font-semibold text-[var(--text-primary)]">{doc.fileName}</div>
                    {doc.exceptionReason && (
                      <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5 flex items-center gap-1">
                        <FileWarning className="w-3 h-3 shrink-0" />
                        <span>{doc.exceptionReason}</span>
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 font-mono-code text-[var(--text-secondary)]">{doc.submissionId}</td>
                  <td className="py-3 px-3 text-[var(--text-secondary)]">{doc.category}</td>
                  <td className="py-3 px-3">
                    <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] font-semibold text-[var(--text-primary)]">
                      {doc.stage}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-14 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            doc.confidence >= 90
                              ? 'bg-emerald-500'
                              : doc.confidence >= 80
                                ? 'bg-amber-500'
                                : 'bg-rose-500'
                          }`}
                          style={{ width: `${doc.confidence}%` }}
                        />
                      </div>
                      <span className="font-mono-code">{doc.confidence}%</span>
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold ${
                        doc.status === 'Verified'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : doc.status === 'Processing'
                            ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                            : doc.status === 'Exception'
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {doc.status === 'Verified' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <AlertCircle className="w-3 h-3" />
                      )}
                      {doc.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => setActiveScreen('ai_workspace')}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 font-semibold text-blue-700 dark:text-cyan-300 hover:bg-blue-500/20"
                    >
                      <Eye className="w-3 h-3" /> Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
