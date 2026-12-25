import React, { useState, useEffect } from 'react';
import {
  BarChart2,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  AlertCircle,
  FileCheck2,
  Database,
  ShieldCheck,
  Search,
  Sparkles,
  Cpu,
  Zap,
} from 'lucide-react';
import { EvaluationSuite, MetricItem } from '../types';
import { getEvaluationMetrics, runLiveEvaluation } from '../api';

export const EvaluationView: React.FC = () => {
  const [suite, setSuite] = useState<EvaluationSuite | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRunningEval, setIsRunningEval] = useState<boolean>(false);
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadEvaluationData();
  }, []);

  const loadEvaluationData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getEvaluationMetrics();
      setSuite(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load evaluation metrics');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunEvaluation = async () => {
    setIsRunningEval(true);
    setError(null);
    try {
      const data = await runLiveEvaluation();
      setSuite(data);
    } catch (err: any) {
      setError(err.message || 'Error executing live evaluation suite');
    } finally {
      setIsRunningEval(false);
    }
  };

  const metrics = suite?.metrics || [];
  const filteredMetrics = filterCategory === 'ALL'
    ? metrics
    : metrics.filter((m) => m.category === filterCategory);

  const measuredMetrics = metrics.filter((m) => m.status === 'MEASURED');
  const passedCount = measuredMetrics.filter((m) => m.passed === true).length;
  const unmeasuredCount = metrics.filter((m) => m.status !== 'MEASURED').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-indigo-400" />
              Measurable AI Evaluations & Ground-Truth Benchmarks
            </h1>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Zero Fabrication
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Persisted test evaluations measured against ground-truth benchmarks. Every metric shows explicit numerators, denominators, thresholds, or honest unmeasured reasons.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRunEvaluation}
            disabled={isRunningEval}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 transition-all shadow-md shadow-indigo-600/20"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunningEval ? 'animate-spin' : ''}`} />
            <span>{isRunningEval ? 'Evaluating Benchmarks...' : 'Re-Run Live Evaluation'}</span>
          </button>
        </div>
      </div>

      {/* Dataset & Evaluation Metadata Banner */}
      {suite && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 shadow-xl backdrop-blur-sm flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-slate-300">
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">Evaluation Run</span>
              <strong className="text-white font-mono">{suite.evaluation_id}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">Ground-Truth Dataset</span>
              <strong className="text-indigo-300 font-mono">{suite.dataset_version}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">Last Run Timestamp</span>
              <span className="text-slate-200">{new Date(suite.run_timestamp).toLocaleString()}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-semibold text-xs">
              {passedCount} / {measuredMetrics.length} Targets Met
            </span>
            <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-400 font-semibold text-xs">
              {unmeasuredCount} Unmeasured / N/A
            </span>
          </div>
        </div>
      )}

      {/* AI Token Efficiency & Observability Banner */}
      {suite?.token_efficiency && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 shadow-xl backdrop-blur-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center space-x-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Benchmark Token Efficiency & Model Latency Lineage
              </h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              Method: {suite.token_efficiency.token_counting_method} ({suite.token_efficiency.measurement_status})
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
              <span className="text-slate-400 text-[10px] block">Cases Evaluated</span>
              <strong className="text-white font-mono text-sm">{suite.token_efficiency.cases_evaluated}</strong>
              <span className="text-slate-500 block text-[10px] mt-0.5">Calls: {suite.token_efficiency.model_calls_count}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
              <span className="text-slate-400 text-[10px] block">Total Benchmark Tokens</span>
              <strong className="text-amber-300 font-mono text-sm">{suite.token_efficiency.total_tokens.toLocaleString()}</strong>
              <span className="text-slate-500 block text-[10px] mt-0.5">
                In: {suite.token_efficiency.input_tokens.toLocaleString()} | Out: {suite.token_efficiency.output_tokens.toLocaleString()}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
              <span className="text-slate-400 text-[10px] block">Avg Tokens / Case</span>
              <strong className="text-white font-mono text-sm">{suite.token_efficiency.avg_tokens_per_case.toLocaleString()}</strong>
              <span className="text-slate-500 block text-[10px] mt-0.5">Median: {suite.token_efficiency.median_tokens_per_case}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
              <span className="text-slate-400 text-[10px] block">P95 Case Tokens</span>
              <strong className="text-white font-mono text-sm">{suite.token_efficiency.p95_tokens_per_case.toLocaleString()}</strong>
              <span className="text-slate-500 block text-[10px] mt-0.5">Retries: {suite.token_efficiency.retry_tokens_consumed} toks</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
              <span className="text-slate-400 text-[10px] block">Avg Call Latency</span>
              <strong className="text-white font-mono text-sm">{suite.token_efficiency.avg_latency_ms} ms</strong>
              <span className="text-slate-500 block text-[10px] mt-0.5">Deterministic / local</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
              <span className="text-slate-400 text-[10px] block">Estimated Cost</span>
              <strong className="text-emerald-400 font-mono text-sm">$0.00 USD</strong>
              <span className="text-emerald-500 block text-[10px] mt-0.5 truncate" title={suite.token_efficiency.cost_status}>
                Zero-cost local
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        {[
          { id: 'ALL', label: 'All Evaluation Suites' },
          { id: 'extraction', label: '1. Loss Run Extraction' },
          { id: 'rag', label: '2. Carrier Appetite RAG' },
          { id: 'placement', label: '3. Placement Hard Exclusions' },
          { id: 'system', label: '4. System & Security' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterCategory(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterCategory === tab.id
                ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Metrics Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden shadow-xl backdrop-blur-sm">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-400 text-xs">
            <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mr-2"></div>
            Loading live evaluation benchmarks...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/70 text-[10px] uppercase font-bold tracking-wider text-slate-400">
                  <th className="py-3 px-4">Metric & Benchmark Target</th>
                  <th className="py-3 px-4">Evaluation Result</th>
                  <th className="py-3 px-4">Numerator / Denominator</th>
                  <th className="py-3 px-4">Threshold</th>
                  <th className="py-3 px-4">Status & Grounding Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredMetrics.map((metric, idx) => {
                  const isMeasured = metric.status === 'MEASURED';
                  const isPassed = metric.passed;

                  return (
                    <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                      {/* Metric Name */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white">{metric.name}</div>
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider font-mono mt-0.5">
                          Category: {metric.category}
                        </div>
                      </td>

                      {/* Measured Result */}
                      <td className="py-3.5 px-4">
                        {isMeasured ? (
                          <div className="flex items-center gap-1.5">
                            {isPassed ? (
                              <CheckCircle className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-400" />
                            )}
                            <span className="font-bold text-sm text-white">
                              {metric.formatted_value}
                            </span>
                          </div>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono text-[11px] font-semibold">
                            {metric.formatted_value}
                          </span>
                        )}
                      </td>

                      {/* Numerator / Denominator */}
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        {metric.numerator !== null && metric.denominator !== null ? (
                          <span>
                            <strong>{metric.numerator}</strong> / {metric.denominator}
                          </span>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>

                      {/* Target Threshold */}
                      <td className="py-3.5 px-4 font-mono text-slate-400">
                        {metric.target_threshold}
                      </td>

                      {/* Status / Reason */}
                      <td className="py-3.5 px-4 max-w-md">
                        {isMeasured ? (
                          <div className="text-[11px] text-slate-300">
                            {metric.reason || 'Verified against ground-truth manifest.'}
                          </div>
                        ) : (
                          <div className="text-[11px] text-amber-400/90 italic flex items-start gap-1">
                            <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                            <span>{metric.reason}</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Honest Benchmarking Notice */}
      <div className="p-4 bg-slate-900/40 border border-slate-800 rounded-xl text-xs text-slate-400 space-y-1">
        <div className="font-semibold text-slate-300 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-indigo-400" />
          Honest Reporting Policy (BR-01 & BR-03 Compliant):
        </div>
        <p>
          InsureIQ operates on zero-cost, verifiable local code. In accordance with platform guidelines, metrics that have not been physically executed are marked as <code>Not run</code> or <code>N/A</code> rather than filled with fabricated numbers.
        </p>
      </div>
    </div>
  );
};
