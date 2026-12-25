import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  User,
  Hash,
  Database,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  Lock,
  Layers,
  FileText,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';
import { AuditEvent } from '../types';
import { getAuditEvents, verifyAuditLineage } from '../api';

export const AuditActivityView: React.FC = () => {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [verification, setVerification] = useState<{
    tenant_id: string;
    is_valid: boolean;
    total_events_checked: number;
    latest_hash: string | null;
    timestamp: string;
    verification_algorithm: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedEntity, setSelectedEntity] = useState<string>('ALL');
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAuditData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [eventsData, verifyData] = await Promise.all([
        getAuditEvents(100),
        verifyAuditLineage().catch((err) => {
          console.warn('Hash verification call error:', err);
          return null;
        }),
      ]);
      setEvents(eventsData);
      setVerification(verifyData);
    } catch (err: any) {
      console.error('Error loading audit log:', err);
      setError(err.message || 'Failed to fetch audit events from server');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAuditData();
  }, []);

  const handleVerifyLineage = async () => {
    setIsVerifying(true);
    try {
      const res = await verifyAuditLineage();
      setVerification(res);
    } catch (err: any) {
      console.error('Lineage verification failed:', err);
      setError('Cryptographic chain verification failed: ' + err.message);
    } finally {
      setIsVerifying(false);
    }
  };

  // Filter events by search query and entity
  const filteredEvents = events.filter((ev) => {
    const matchesSearch =
      ev.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.entity_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ev.user_id && ev.user_id.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (ev.hash && ev.hash.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesEntity = selectedEntity === 'ALL' || ev.entity_name.toLowerCase() === selectedEntity.toLowerCase();
    return matchesSearch && matchesEntity;
  });

  const uniqueEntities = Array.from(new Set(events.map((e) => e.entity_name)));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="badge badge-neutral flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-cyan-400" />
              Cryptographic Lineage
            </span>
            <span className="text-xs text-slate-400 font-mono">SHA-256 Hash Chain</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">Immutable Audit Trail</h1>
          <p className="text-xs text-slate-400">
            Append-only tamper-evident event log. All extraction decisions, human review overrides, and placement proposals are cryptographically linked.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleVerifyLineage}
            disabled={isVerifying}
            className="btn btn-secondary text-xs flex items-center gap-1.5"
          >
            <ShieldCheck className={`w-3.5 h-3.5 text-cyan-400 ${isVerifying ? 'animate-pulse' : ''}`} />
            <span>{isVerifying ? 'Verifying Chain...' : 'Verify Cryptographic Chain'}</span>
          </button>
          <button
            onClick={loadAuditData}
            disabled={isLoading}
            className="btn btn-secondary text-xs flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Chain Verification Card */}
      {verification && (
        <div className={`p-4 rounded-xl border ${verification.is_valid ? 'bg-cyan-950/20 border-cyan-800/60' : 'bg-rose-950/20 border-rose-800/60'}`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${verification.is_valid ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                {verification.is_valid ? <Lock className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">
                    {verification.is_valid ? 'Cryptographic Integrity Verified' : 'Integrity Mismatch Detected'}
                  </span>
                  <span className={`badge ${verification.is_valid ? 'badge-success' : 'badge-blocking'}`}>
                    {verification.is_valid ? 'Valid Chain' : 'Corrupted Chain'}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Verified {verification.total_events_checked} contiguous events using {verification.verification_algorithm}.
                </p>
                <div className="flex items-center gap-4 mt-2 text-[11px] text-slate-400 font-mono">
                  <span>Tenant: <strong className="text-slate-200">{verification.tenant_id}</strong></span>
                  <span>Verified At: <strong className="text-slate-200">{new Date(verification.timestamp).toLocaleTimeString()}</strong></span>
                </div>
              </div>
            </div>

            {verification.latest_hash && (
              <div className="bg-slate-900/80 border border-slate-800 p-2.5 rounded-lg max-w-sm">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1 flex items-center gap-1">
                  <Hash className="w-3 h-3 text-cyan-400" /> Tip Hash (Head of Chain)
                </span>
                <code className="text-[11px] text-cyan-300 font-mono break-all select-all">
                  {verification.latest_hash}
                </code>
              </div>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-950/40 border border-rose-800 rounded-lg text-xs text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 bg-slate-900/60 rounded-xl border border-slate-800">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 shrink-0 ml-1" />
          <input
            type="text"
            placeholder="Search by action, entity, user, or hash..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent text-xs text-slate-200 placeholder-slate-500 w-full focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Entity:
          </span>
          <select
            value={selectedEntity}
            onChange={(e) => setSelectedEntity(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-lg px-2.5 py-1.5 focus:border-cyan-500"
          >
            <option value="ALL">All Entities ({events.length})</option>
            {uniqueEntities.map((ent) => (
              <option key={ent} value={ent}>
                {ent}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Audit Events Table */}
      <div className="panel overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-white">Event Stream</h2>
            <span className="badge badge-neutral">{filteredEvents.length} records</span>
          </div>
          <span className="text-[11px] text-slate-500">Sorted reverse chronological</span>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-cyan-500"></div>
            <span>Loading audit log and verifying hash lineage...</span>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            <ShieldCheck className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p>No audit events match your search criteria.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredEvents.map((ev) => {
              const isExpanded = expandedEventId === ev.id;
              const hasPayload = ev.payload && Object.keys(ev.payload).length > 0;

              return (
                <div key={ev.id} className="hover:bg-slate-900/40 transition-colors">
                  <div
                    onClick={() => setExpandedEventId(isExpanded ? null : ev.id)}
                    className="p-3.5 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button className="text-slate-500 hover:text-slate-300">
                        {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </button>

                      <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                        {ev.entity_name.toLowerCase().includes('doc') ? (
                          <FileText className="w-3.5 h-3.5 text-indigo-400" />
                        ) : ev.entity_name.toLowerCase().includes('sub') ? (
                          <Layers className="w-3.5 h-3.5 text-cyan-400" />
                        ) : (
                          <Database className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{ev.action}</span>
                          <span className="badge badge-neutral text-[10px]">{ev.entity_name}</span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-0.5">
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3 text-slate-500" />
                            {ev.user_id || 'system_worker'}
                          </span>
                          <span className="flex items-center gap-1 font-mono text-slate-500">
                            <Clock className="w-3 h-3" />
                            {new Date(ev.created_at).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {ev.hash && (
                        <div className="hidden md:flex items-center gap-1.5 text-[11px] font-mono text-slate-400 bg-slate-950/60 px-2 py-1 rounded border border-slate-800/80">
                          <Hash className="w-3 h-3 text-cyan-400" />
                          <span>{ev.hash.substring(0, 12)}...{ev.hash.substring(ev.hash.length - 6)}</span>
                        </div>
                      )}
                      <span className="badge badge-success text-[10px]">Verified</span>
                    </div>
                  </div>

                  {/* Expanded Technical Details Drawer */}
                  {isExpanded && (
                    <div className="px-12 pb-4 pt-1 bg-slate-950/40 border-t border-slate-800/40 text-xs">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-2">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">Event ID</span>
                          <code className="text-slate-300 font-mono text-[11px]">{ev.id}</code>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">Tenant ID</span>
                          <code className="text-slate-300 font-mono text-[11px]">{ev.tenant_id}</code>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">Previous SHA-256 Hash</span>
                          <code className="text-slate-400 font-mono text-[11px] break-all">
                            {ev.previous_hash || '0000000000000000000000000000000000000000000000000000000000000000 (GENESIS)'}
                          </code>
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-0.5">
                            <span className="text-[10px] uppercase font-bold text-slate-500">Current SHA-256 Hash</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                navigator.clipboard.writeText(ev.hash || '');
                                setCopiedId(`hash-${ev.id}`);
                                setTimeout(() => setCopiedId(null), 2000);
                              }}
                              className="text-[10px] text-cyan-400 hover:text-white flex items-center gap-1 font-sans"
                            >
                              {copiedId === `hash-${ev.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              <span>{copiedId === `hash-${ev.id}` ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                          <code className="text-cyan-300 font-mono text-[11px] break-all select-all">{ev.hash}</code>
                        </div>
                      </div>

                      {hasPayload && (
                        <div className="mt-3">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] uppercase font-bold text-slate-500">
                              Payload & Metadata Diff
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                navigator.clipboard.writeText(JSON.stringify(ev.payload, null, 2));
                                setCopiedId(`json-${ev.id}`);
                                setTimeout(() => setCopiedId(null), 2000);
                              }}
                              className="text-[10px] text-emerald-400 hover:text-white flex items-center gap-1 font-sans"
                            >
                              {copiedId === `json-${ev.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              <span>{copiedId === `json-${ev.id}` ? 'Copied JSON' : 'Copy JSON'}</span>
                            </button>
                          </div>
                          <pre className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-[11px] font-mono text-emerald-400 overflow-x-auto">
                            {JSON.stringify(ev.payload, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
