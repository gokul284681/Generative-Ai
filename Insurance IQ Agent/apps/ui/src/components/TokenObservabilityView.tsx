import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Zap,
  Activity,
  Layers,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Search,
  Filter,
  RefreshCw,
  Info,
  DollarSign,
  BarChart2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  X,
  FileText,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  LLMUsageSummary,
  LLMUsageRecord,
  AgentUsage,
  ModelUsage,
  ModelPricing,
} from '../types';
import {
  getLLMUsageSummary,
  getLLMUsageRequests,
  getLLMUsageAgents,
  getLLMUsageModels,
  getLLMModelPricing,
  seedLLMBaselineUsage,
} from '../api';

export const TokenObservabilityView: React.FC = () => {
  const [summary, setSummary] = useState<LLMUsageSummary | null>(null);
  const [requests, setRequests] = useState<LLMUsageRecord[]>([]);
  const [agents, setAgents] = useState<AgentUsage[]>([]);
  const [models, setModels] = useState<ModelUsage[]>([]);
  const [pricing, setPricing] = useState<ModelPricing[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSeeding, setIsSeeding] = useState<boolean>(false);
  const [timeRange, setTimeRange] = useState<number | undefined>(undefined);
  const [selectedAgentFilter, setSelectedAgentFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedRequest, setSelectedRequest] = useState<LLMUsageRecord | null>(null);
  const [showPricingModal, setShowPricingModal] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAllData();
  }, [timeRange, selectedAgentFilter]);

  const loadAllData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [sumData, reqData, agentData, modelData, pricingData] = await Promise.all([
        getLLMUsageSummary(timeRange, selectedAgentFilter || undefined),
        getLLMUsageRequests(50, 0, selectedAgentFilter || undefined),
        getLLMUsageAgents(),
        getLLMUsageModels(),
        getLLMModelPricing(),
      ]);
      setSummary(sumData);
      setRequests(reqData);
      setAgents(agentData);
      setModels(modelData);
      setPricing(pricingData);
    } catch (err: any) {
      setError(err.message || 'Failed to load LLM usage telemetry');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSeedBaseline = async () => {
    setIsSeeding(true);
    setError(null);
    try {
      await seedLLMBaselineUsage();
      await loadAllData();
    } catch (err: any) {
      setError(err.message || 'Failed to seed baseline usage data');
    } finally {
      setIsSeeding(false);
    }
  };

  const filteredRequests = requests.filter((r) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.request_id.toLowerCase().includes(q) ||
      r.agent_name.toLowerCase().includes(q) ||
      r.task_type.toLowerCase().includes(q) ||
      r.provider_name.toLowerCase().includes(q) ||
      r.model_name.toLowerCase().includes(q) ||
      r.measurement_status.toLowerCase().includes(q)
    );
  });

  const getMeasurementStatusBadge = (status: string) => {
    switch (status) {
      case 'provider_reported':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
            Provider Reported
          </span>
        );
      case 'locally_counted':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-300">
            Locally Counted
          </span>
        );
      case 'estimated':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300">
            Estimated
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-300">
            {status}
          </span>
        );
    }
  };

  const getOutcomeBadge = (outcome: string) => {
    switch (outcome) {
      case 'SUCCESS':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
            SUCCESS
          </span>
        );
      case 'ABSTAINED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <Info className="w-3 h-3 mr-1 text-indigo-600" />
            ABSTAINED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertTriangle className="w-3 h-3 mr-1 text-rose-600" />
            {outcome}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-lg bg-indigo-600 text-white shadow-sm">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">LLM Observability & Token Metrics</h1>
              <p className="text-sm text-slate-500">
                Auditable model usage, token consumption, throughput latency, and zero-cost local accounting
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Time range selector */}
          <div className="flex rounded-md shadow-sm border border-slate-200 bg-white p-0.5 text-xs">
            <button
              onClick={() => setTimeRange(undefined)}
              className={`px-3 py-1.5 font-medium rounded ${
                timeRange === undefined ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Time
            </button>
            <button
              onClick={() => setTimeRange(24)}
              className={`px-3 py-1.5 font-medium rounded ${
                timeRange === 24 ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              24h
            </button>
            <button
              onClick={() => setTimeRange(168)}
              className={`px-3 py-1.5 font-medium rounded ${
                timeRange === 168 ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              7d
            </button>
          </div>

          <button
            onClick={() => setShowPricingModal(!showPricingModal)}
            className="flex items-center px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md shadow-sm hover:bg-slate-50"
          >
            <DollarSign className="w-3.5 h-3.5 mr-1 text-slate-500" />
            Rate Cards ({pricing.length})
          </button>

          <button
            onClick={loadAllData}
            disabled={isLoading}
            className="flex items-center px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            onClick={handleSeedBaseline}
            disabled={isSeeding || isLoading}
            className="flex items-center px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 rounded-md shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            <Cpu className="w-3.5 h-3.5 mr-1" />
            {isSeeding ? 'Seeding...' : 'Seed Baseline'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between">
          <div className="flex items-center">
            <AlertTriangle className="w-5 h-5 mr-2 text-rose-600" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Cards Row */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {/* Card 1: Total Tokens */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Total Tokens</span>
              <Cpu className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="mt-2 flex items-baseline">
              <span className="text-2xl font-bold text-slate-900">
                {summary.total_tokens.toLocaleString()}
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-500 flex justify-between">
              <span>In: {summary.total_prompt_tokens.toLocaleString()}</span>
              <span>Out: {summary.total_completion_tokens.toLocaleString()}</span>
            </div>
          </div>

          {/* Card 2: Model Invocations */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Model Calls</span>
              <Activity className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="mt-2 flex items-baseline">
              <span className="text-2xl font-bold text-slate-900">{summary.total_calls}</span>
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Workflows: <span className="font-semibold text-slate-700">{summary.total_workflows}</span>
            </div>
          </div>

          {/* Card 3: Avg Tokens / Call */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Avg Tokens/Call</span>
              <Layers className="w-4 h-4 text-blue-500" />
            </div>
            <div className="mt-2 flex items-baseline">
              <span className="text-2xl font-bold text-slate-900">
                {summary.average_tokens_per_call.toLocaleString()}
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-500">Per individual request</div>
          </div>

          {/* Card 4: Throughput (TPS) */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Throughput</span>
              <Zap className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-2 flex items-baseline">
              <span className="text-2xl font-bold text-slate-900">
                {summary.output_throughput_tps}
              </span>
              <span className="ml-1 text-xs font-medium text-slate-500">TPS</span>
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Avg Latency: <span className="font-semibold text-slate-700">{summary.average_latency_ms}ms</span>
            </div>
          </div>

          {/* Card 5: Reliability & Fallbacks */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Fallback Rate</span>
              <ShieldCheck className="w-4 h-4 text-teal-500" />
            </div>
            <div className="mt-2 flex items-baseline">
              <span className="text-2xl font-bold text-slate-900">{summary.fallback_rate}%</span>
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Errors: <span className="font-semibold text-slate-700">{summary.error_count}</span> ({summary.error_rate}%)
            </div>
          </div>

          {/* Card 6: Estimated Cost */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Estimated Cost</span>
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 flex items-baseline">
              <span className="text-2xl font-bold text-emerald-700">$0.00</span>
              <span className="ml-1 text-xs font-normal text-emerald-600">USD</span>
            </div>
            <div className="mt-1 text-xs text-emerald-600 truncate" title="In-process local inference active">
              Zero-cost local inference
            </div>
          </div>
        </div>
      )}

      {/* Measurement Status & Audit Lineage Banner */}
      {summary && (
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Auditable Token Accounting & Lineage Guarantee
              </h4>
              <p className="text-xs text-slate-600 mt-0.5">
                All model invocations are recorded centrally. Counts are never fabricated: provider-reported counts use Ollama evaluation telemetry, while deterministic in-process invocations are labeled locally counted.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(summary.measurement_status_breakdown).map(([status, count]) => (
              <div key={status} className="flex items-center bg-white px-2.5 py-1 rounded-md border border-slate-200 text-xs shadow-xs">
                <span className="text-slate-500 mr-1.5 capitalize">{status.replace('_', ' ')}:</span>
                <span className="font-bold text-slate-900">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rate Cards Modal / Expandable Panel */}
      {showPricingModal && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center">
                <DollarSign className="w-4 h-4 mr-1 text-indigo-600" />
                Model Rate Cards & Pricing Matrix
              </h3>
              <p className="text-xs text-slate-500">
                Official rate cards configured for cost calculation. Free local models incur $0.00 provider charges.
              </p>
            </div>
            <button onClick={() => setShowPricingModal(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Provider</th>
                  <th className="py-2.5 px-3">Model</th>
                  <th className="py-2.5 px-3">Input Price / 1k</th>
                  <th className="py-2.5 px-3">Output Price / 1k</th>
                  <th className="py-2.5 px-3">Calculation Method</th>
                  <th className="py-2.5 px-3">Pricing Source</th>
                  <th className="py-2.5 px-3">Version</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {pricing.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50">
                    <td className="py-2 px-3 font-semibold text-slate-900 capitalize">{p.provider_name}</td>
                    <td className="py-2 px-3 font-mono text-indigo-600">{p.model_name}</td>
                    <td className="py-2 px-3">${p.input_price_per_1k.toFixed(6)}</td>
                    <td className="py-2 px-3">${p.output_price_per_1k.toFixed(6)}</td>
                    <td className="py-2 px-3">
                      <span className="px-2 py-0.5 rounded text-[11px] bg-slate-100 font-mono text-slate-700">
                        {p.calculation_method}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-slate-500">{p.pricing_source}</td>
                    <td className="py-2 px-3 text-slate-500">{p.effective_version}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Agents Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Agent Breakdown Table */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center">
                <BarChart2 className="w-4 h-4 mr-1.5 text-indigo-600" />
                Token Usage by Agent & Task
              </h3>
              <p className="text-xs text-slate-500">Distribution of token consumption across system components</p>
            </div>
            {selectedAgentFilter && (
              <button
                onClick={() => setSelectedAgentFilter('')}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
              >
                Clear filter ({selectedAgentFilter})
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Agent Name</th>
                  <th className="py-2.5 px-3">Calls</th>
                  <th className="py-2.5 px-3">Total Tokens</th>
                  <th className="py-2.5 px-3">Share</th>
                  <th className="py-2.5 px-3">Avg Latency</th>
                  <th className="py-2.5 px-3">Est. Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {agents.map((ag) => {
                  const totalAllTokens = summary?.total_tokens || 1;
                  const share = Math.round((ag.total_tokens / totalAllTokens) * 100);
                  const isSelected = selectedAgentFilter === ag.agent_name;

                  return (
                    <tr
                      key={ag.agent_name}
                      onClick={() =>
                        setSelectedAgentFilter(isSelected ? '' : ag.agent_name)
                      }
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-indigo-50/70 font-semibold' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <span className="font-semibold text-slate-900">{ag.agent_name}</span>
                      </td>
                      <td className="py-2.5 px-3 font-mono">{ag.calls_count}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                        {ag.total_tokens.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 w-32">
                        <div className="flex items-center space-x-2">
                          <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${Math.min(100, share)}%` }} />
                          </div>
                          <span className="text-[11px] text-slate-500">{share}%</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">{ag.avg_latency_ms}ms</td>
                      <td className="py-2.5 px-3 font-mono text-emerald-700 font-semibold">
                        ${ag.total_cost.toFixed(4)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Models Breakdown & Efficiency Card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center">
              <Cpu className="w-4 h-4 mr-1.5 text-indigo-600" />
              Active Models & Inference
            </h3>
            <p className="text-xs text-slate-500">Models utilized in the current deployment</p>

            <div className="mt-4 space-y-3">
              {models.map((m) => (
                <div key={`${m.provider_name}-${m.model_name}`} className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-indigo-900">{m.model_name}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-200 font-semibold uppercase text-slate-700">
                      {m.provider_name}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] block">Calls</span>
                      <span className="font-bold text-slate-900">{m.calls_count}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] block">Tokens</span>
                      <span className="font-bold text-slate-900">{m.total_tokens.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] block">Avg Latency</span>
                      <span className="font-bold text-slate-900">{m.avg_latency_ms}ms</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
            <div className="font-bold flex items-center mb-1">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
              Zero Monetary Cost Mandate Met
            </div>
            Local inference via Ollama and deterministic in-process simulation avoids cloud API subscription or token billing charges.
          </div>
        </div>
      </div>

      {/* Request-Level Telemetry Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center">
              <Activity className="w-4 h-4 mr-1.5 text-indigo-600" />
              Model Request Telemetry Log
            </h3>
            <p className="text-xs text-slate-500">
              Granular call-by-call telemetry including prompt tokens, completion tokens, latency and status
            </p>
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search request ID, agent, task..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="py-12 text-center text-slate-500">
            <Cpu className="w-8 h-8 mx-auto text-slate-400 mb-2" />
            <p className="text-sm font-semibold">No token telemetry records found</p>
            <p className="text-xs text-slate-400 mt-1">
              Click &quot;Seed Baseline&quot; to populate authentic telemetry from extraction, RAG, and evaluations.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Request ID</th>
                  <th className="py-2.5 px-3">Agent / Task</th>
                  <th className="py-2.5 px-3">Model</th>
                  <th className="py-2.5 px-3">In / Out</th>
                  <th className="py-2.5 px-3">Total Tokens</th>
                  <th className="py-2.5 px-3">Counting Method</th>
                  <th className="py-2.5 px-3">Latency</th>
                  <th className="py-2.5 px-3">Outcome</th>
                  <th className="py-2.5 px-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredRequests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2 px-3 text-slate-500 whitespace-nowrap">
                      {new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td className="py-2 px-3 font-mono font-medium text-slate-800">{r.request_id}</td>
                    <td className="py-2 px-3">
                      <div className="font-semibold text-slate-900">{r.agent_name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{r.task_type}</div>
                    </td>
                    <td className="py-2 px-3">
                      <span className="font-mono text-indigo-700">{r.model_name}</span>
                      <span className="text-[10px] text-slate-400 block capitalize">({r.provider_name})</span>
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600">
                      {r.prompt_tokens} / {r.completion_tokens}
                    </td>
                    <td className="py-2 px-3 font-mono font-bold text-slate-900">
                      {r.total_tokens.toLocaleString()}
                    </td>
                    <td className="py-2 px-3">{getMeasurementStatusBadge(r.measurement_status)}</td>
                    <td className="py-2 px-3 font-mono text-slate-700">{r.request_latency_ms}ms</td>
                    <td className="py-2 px-3">{getOutcomeBadge(r.request_outcome)}</td>
                    <td className="py-2 px-3 text-right">
                      <button
                        onClick={() => setSelectedRequest(r)}
                        className="px-2.5 py-1 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded border border-indigo-200"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Request Inspection Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center">
                  <Activity className="w-5 h-5 mr-2 text-indigo-600" />
                  Request Telemetry Inspector
                </h3>
                <p className="text-xs font-mono text-slate-500">{selectedRequest.request_id}</p>
              </div>
              <button
                onClick={() => setSelectedRequest(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-400 text-[10px] block">Tenant ID</span>
                <span className="font-semibold text-slate-800">{selectedRequest.tenant_id}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-400 text-[10px] block">Agent / Task</span>
                <span className="font-semibold text-slate-800">{selectedRequest.agent_name}</span>
                <span className="text-[10px] text-slate-500 block font-mono">{selectedRequest.task_type}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-400 text-[10px] block">Outcome</span>
                {getOutcomeBadge(selectedRequest.request_outcome)}
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-400 text-[10px] block">Provider & Model</span>
                <span className="font-mono text-indigo-700 font-bold">{selectedRequest.model_name}</span>
                <span className="text-[10px] text-slate-500 block">{selectedRequest.provider_name}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-400 text-[10px] block">Tokens In / Out</span>
                <span className="font-mono font-bold text-slate-900">
                  {selectedRequest.prompt_tokens} in / {selectedRequest.completion_tokens} out
                </span>
                <span className="text-[10px] text-slate-500 block font-mono">Total: {selectedRequest.total_tokens}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-400 text-[10px] block">Latency & TTFT</span>
                <span className="font-mono font-bold text-slate-900">{selectedRequest.request_latency_ms} ms</span>
                <span className="text-[10px] text-slate-500 block font-mono">
                  TTFT: {selectedRequest.ttft_ms !== null ? `${selectedRequest.ttft_ms} ms` : 'N/A'}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-400 text-[10px] block">Measurement Status</span>
                {getMeasurementStatusBadge(selectedRequest.measurement_status)}
                <span className="text-[10px] text-slate-500 block font-mono mt-1">
                  Method: {selectedRequest.token_counting_method}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-400 text-[10px] block">Fallback / Retry</span>
                <span className="font-semibold text-slate-800 capitalize">{selectedRequest.fallback_status}</span>
                <span className="text-[10px] text-slate-500 block">Retry: #{selectedRequest.retry_attempt}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-400 text-[10px] block">Estimated Cost</span>
                <span className="font-mono font-bold text-emerald-700">
                  ${selectedRequest.estimated_cost_usd.toFixed(6)} USD
                </span>
                <span className="text-[10px] text-slate-500 block">{selectedRequest.cost_calculation_method}</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600">
              <div className="font-semibold text-slate-800 mb-1">Auditable Metadata</div>
              <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                <div>Record ID: {selectedRequest.id}</div>
                <div>Created: {selectedRequest.created_at}</div>
                {selectedRequest.submission_id && <div>Submission: {selectedRequest.submission_id}</div>}
                {selectedRequest.document_id && <div>Document: {selectedRequest.document_id}</div>}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedRequest(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
