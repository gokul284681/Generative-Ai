import React, { useState, useEffect } from 'react';
import { Search, BookOpen, AlertTriangle, CheckCircle, ExternalLink, HelpCircle, Sparkles, ShieldAlert, FileText, Copy, Check } from 'lucide-react';
import { CarrierGuide, CarrierQueryResponse } from '../types';
import { listCarrierGuides, queryCarrierAppetite } from '../api';

const SAMPLE_BENCHMARK_PROMPTS = [
  {
    label: 'Northwind Max Revenue',
    carrier: 'Northwind Mutual',
    query: 'What is the maximum annual revenue limit for accounts under Northwind Mutual commercial appetite?',
  },
  {
    label: 'Pinecrest Operating Radius',
    carrier: 'Pinecrest Casualty',
    query: 'What is the maximum operating radius allowed for trucking fleets under Pinecrest Casualty?',
  },
  {
    label: 'Northwind Roofing Exclusion',
    carrier: 'Northwind Mutual',
    query: 'Does Northwind Mutual write roofing contractors or exterior siding operations?',
  },
  {
    label: 'BlueRidge Employee Limit',
    carrier: 'BlueRidge Insurance',
    query: 'What is the maximum employee count allowed for manufacturing risks under BlueRidge Insurance?',
  },
  {
    label: 'Orion High-Hazard Minimum Premium',
    carrier: 'Orion Specialty',
    query: 'What is the minimum annual policy premium for environmental contractor coverage with Orion Specialty?',
  },
  {
    label: 'Example B: Out-of-Scope Aviation (Abstention)',
    carrier: undefined,
    query: 'Which of our carrier partners writes commercial aviation hull coverage for private corporate jets?',
  },
  {
    label: 'Example B: Deep-Sea Diving (Abstention)',
    carrier: undefined,
    query: 'What are the deductible terms for offshore deep-sea saturation diving contractors?',
  },
];

export const CarrierKnowledgeView: React.FC = () => {
  const [guides, setGuides] = useState<CarrierGuide[]>([]);
  const [selectedCarrier, setSelectedCarrier] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [queryResult, setQueryResult] = useState<CarrierQueryResponse | null>(null);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isLoadingGuides, setIsLoadingGuides] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadGuides();
  }, []);

  const loadGuides = async () => {
    setIsLoadingGuides(true);
    setError(null);
    try {
      const data = await listCarrierGuides();
      setGuides(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load carrier guidelines');
    } finally {
      setIsLoadingGuides(false);
    }
  };

  const handleSearch = async (queryText?: string, targetCarrier?: string) => {
    const q = (queryText !== undefined ? queryText : searchQuery).trim();
    if (!q) return;

    setIsSearching(true);
    setError(null);
    try {
      const carrierFilter = targetCarrier !== undefined ? targetCarrier : (selectedCarrier === 'ALL' ? undefined : selectedCarrier);
      const res = await queryCarrierAppetite(q, carrierFilter);
      setQueryResult(res);
    } catch (err: any) {
      setError(err.message || 'Error querying carrier knowledge engine');
    } finally {
      setIsSearching(false);
    }
  };

  const filteredGuides = selectedCarrier === 'ALL'
    ? guides
    : guides.filter((g) => g.carrier_name === selectedCarrier);

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-400" />
              Carrier Appetite Knowledge & Hybrid RAG
            </h1>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              Deterministic Grounding
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Search approved carrier guidelines with page-level citations. Anti-hallucination engine strictly abstains when evidence is missing (Example B).
          </p>
        </div>
      </div>

      {/* RAG Query & Search Console */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 shadow-xl backdrop-blur-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Ask an underwriting question (e.g. revenue thresholds, fleet caps, hard exclusions)..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-4 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedCarrier}
              onChange={(e) => setSelectedCarrier(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="ALL">All Approved Carriers (6)</option>
              {guides.map((g) => (
                <option key={g.id} value={g.carrier_name}>
                  {g.carrier_name}
                </option>
              ))}
            </select>

            <button
              onClick={() => handleSearch()}
              disabled={isSearching || !searchQuery.trim()}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 transition-all shadow-md shadow-indigo-600/20"
            >
              {isSearching ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Retrieving...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
                  <span>Ask RAG Engine</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Suggestion Chips */}
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 mb-2">
            <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
            <span>Benchmark Verification Prompts:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_BENCHMARK_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setSearchQuery(prompt.query);
                  if (prompt.carrier) setSelectedCarrier(prompt.carrier);
                  else setSelectedCarrier('ALL');
                  handleSearch(prompt.query, prompt.carrier);
                }}
                className={`text-[11px] px-2.5 py-1 rounded-md border transition-all text-left ${
                  prompt.carrier === undefined
                    ? 'bg-amber-950/30 text-amber-300 border-amber-800/50 hover:bg-amber-900/40'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-indigo-500/50 hover:text-white'
                }`}
              >
                {prompt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Query Result Card */}
      {queryResult && (
        <div className={`rounded-xl border p-5 shadow-xl transition-all ${
          queryResult.should_abstain
            ? 'bg-amber-950/20 border-amber-800/60'
            : 'bg-slate-900/80 border-slate-800'
        }`}>
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-4">
            <div className="flex items-center gap-2">
              {queryResult.should_abstain ? (
                <ShieldAlert className="w-5 h-5 text-amber-400" />
              ) : (
                <CheckCircle className="w-5 h-5 text-emerald-400" />
              )}
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                {queryResult.should_abstain ? 'Explicit RAG Abstention (BR-03 & Example B)' : 'Evidence-Grounded Answer'}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span>Model: <code className="text-indigo-300">{queryResult.model}</code></span>
              <span>Latency: <strong className="text-slate-200">{queryResult.latency_ms} ms</strong></span>
              <span>Confidence: <strong className={queryResult.should_abstain ? 'text-amber-400' : 'text-emerald-400'}>
                {Math.round(queryResult.confidence_score * 100)}%
              </strong></span>
            </div>
          </div>

          {/* Abstention Banner */}
          {queryResult.should_abstain ? (
            <div className="space-y-3">
              <div className="p-3.5 bg-amber-900/30 border border-amber-700/50 rounded-lg text-xs text-amber-200 space-y-1.5">
                <div className="font-semibold flex items-center gap-1.5 text-amber-300">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Anti-Hallucination Policy Triggered
                </div>
                <p>{queryResult.answer}</p>
                {queryResult.abstention_reason && (
                  <p className="text-[11px] text-amber-400/90 italic">
                    Reason: {queryResult.abstention_reason}
                  </p>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Notice: InsureIQ strictly prohibits fabricating carrier underwriting terms. If an exposure is outside our 6 partner guidelines, the model will not guess.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                  <span className="badge badge-info text-[9px]">
                    Model-Generated Underwriting Synthesis
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(queryResult.answer);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="btn btn-secondary text-[11px] py-1 px-2.5 flex items-center gap-1.5"
                    title="Copy Answer to Clipboard"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                    <span>{copied ? 'Copied' : 'Copy Synthesis'}</span>
                  </button>
                </div>
                <div className="text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-line">
                  {queryResult.answer}
                </div>
              </div>

              {/* Citations List */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <ExternalLink className="w-3.5 h-3.5 text-indigo-400" />
                    Primary Source Evidence ({queryResult.citations.length} Verified Citations)
                  </h4>
                  <span className="badge badge-success text-[9px]">Grounded via Hybrid RAG</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {queryResult.citations.map((cite, cIdx) => (
                    <div
                      key={cIdx}
                      className="bg-slate-950/70 border border-slate-800 rounded-lg p-3 space-y-1.5 hover:border-slate-700 transition-all"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-indigo-300">{cite.carrier_name}</span>
                        <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-semibold border border-indigo-500/30">
                          {cite.section_name} • Page {cite.page_number}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 font-mono italic bg-slate-900/60 p-2 rounded border border-slate-850">
                        "{cite.snippet}"
                      </p>
                      <div className="text-[10px] text-slate-500 pt-1 flex justify-between">
                        <span>Relevance Match: {Math.round(cite.relevance_score * 100)}%</span>
                        <span className="text-slate-400">{cite.guide_title}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Carrier Guides Catalog Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-400" />
            Approved Carrier Underwriting Portfolios ({filteredGuides.length})
          </h2>
          <span className="text-[11px] text-slate-400">
            6 synthetic partner carriers indexed locally
          </span>
        </div>

        {isLoadingGuides ? (
          <div className="flex items-center justify-center py-12 text-slate-400 text-xs">
            <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mr-2"></div>
            Loading carrier guides...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGuides.map((guide) => (
              <div
                key={guide.id}
                className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3 hover:border-indigo-500/40 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-white">{guide.carrier_name}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Active
                    </span>
                  </div>
                  <h3 className="text-xs text-slate-300 font-medium line-clamp-1">{guide.title}</h3>
                  <div className="text-[11px] text-slate-500 mt-0.5">Effective: {guide.effective_date}</div>

                  {/* Lines of Business */}
                  <div className="mt-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Lines:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {guide.lines.map((line, lIdx) => (
                        <span
                          key={lIdx}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800"
                        >
                          {line}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Hard Exclusions */}
                  <div className="mt-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-rose-400" />
                      Deterministic Hard Exclusions:
                    </span>
                    <ul className="mt-1 space-y-0.5">
                      {guide.hard_exclusions.slice(0, 3).map((excl, eIdx) => (
                        <li key={eIdx} className="text-[11px] text-slate-400 flex items-start gap-1">
                          <span className="text-rose-500">•</span>
                          <span className="line-clamp-1">{excl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    Max Rev: <strong className="text-slate-200">{guide.financial_limits?.max_annual_revenue || 'Specialty'}</strong>
                  </span>
                  <button
                    onClick={() => {
                      setSelectedCarrier(guide.carrier_name);
                      setSearchQuery(`What are the underwriting criteria and exclusions for ${guide.carrier_name}?`);
                      handleSearch(`What are the underwriting criteria and exclusions for ${guide.carrier_name}?`, guide.carrier_name);
                    }}
                    className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
                  >
                    <span>Query Guide</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
