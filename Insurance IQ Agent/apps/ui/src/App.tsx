import React, { useState, useEffect } from 'react';
import { Banner } from './components/Banner';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { OverviewView } from './components/OverviewView';
import { SubmissionWorkspaceView } from './components/SubmissionWorkspaceView';
import { LossRunWorkspace } from './components/LossRunWorkspace';
import { ReviewQueue } from './components/ReviewQueue';
import { RenewalSummaryView } from './components/RenewalSummaryView';
import { CarrierKnowledgeView } from './components/CarrierKnowledgeView';
import { PlacementView } from './components/PlacementView';
import { EvaluationView } from './components/EvaluationView';
import { TokenObservabilityView } from './components/TokenObservabilityView';
import { AuditActivityView } from './components/AuditActivityView';
import { SystemHealthView } from './components/SystemHealthView';
import {
  Document,
  NormalizedClaim,
  ValidationFlag,
  LossRunAnalytics,
  RenewalSummary,
  UserPersona,
} from './types';
import {
  login,
  listDocuments,
  getDocumentClaims,
  getDocumentFlags,
  getDocumentAnalytics,
  getDocumentSummary,
  getSystemHealth,
  listSubmissions,
} from './api';
import { AlertTriangle, RefreshCw, X } from 'lucide-react';

const DEFAULT_PERSONAS: UserPersona[] = [
  {
    id: 'u-priya-1',
    name: 'Priya Sharma',
    email: 'priya@insureiq.local',
    role: 'account_manager',
    tenant_id: 'tenant-1',
  },
  {
    id: 'u-raj-1',
    name: 'Raj Patel',
    email: 'raj@insureiq.local',
    role: 'broker',
    tenant_id: 'tenant-1',
  },
  {
    id: 'u-dana-1',
    name: 'Dana Vance',
    email: 'dana@insureiq.local',
    role: 'compliance_reviewer',
    tenant_id: 'tenant-1',
  },
];

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<UserPersona>(DEFAULT_PERSONAS[0]);
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [claims, setClaims] = useState<NormalizedClaim[]>([]);
  const [flags, setFlags] = useState<ValidationFlag[]>([]);
  const [analytics, setAnalytics] = useState<LossRunAnalytics | null>(null);
  const [summary, setSummary] = useState<RenewalSummary | null>(null);
  const [submissionsCount, setSubmissionsCount] = useState<number>(8);
  const [providerStatus, setProviderStatus] = useState<string>('DETERMINISTIC (100% Decimal Precision)');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [operationalError, setOperationalError] = useState<{ message: string; correlationId?: string } | null>(null);

  // Initial Authentication and Data Fetch
  useEffect(() => {
    async function init() {
      setIsLoading(true);
      setOperationalError(null);
      try {
        await login(currentUser.email, 'demo1234');
        const health = await getSystemHealth().catch(() => null);
        if (health?.notice) {
          setProviderStatus('DETERMINISTIC (BR-01 Compliant)');
        }
        await loadDocuments();
        const subs = await listSubmissions().catch(() => []);
        if (subs && Array.isArray(subs)) {
          setSubmissionsCount(subs.length);
        }
      } catch (err: any) {
        console.error('Initialization error:', err);
        setOperationalError({
          message: err.message || 'Failed connecting to InsureIQ Engine',
          correlationId: `req-${Math.random().toString(36).substring(2, 10)}`,
        });
      } finally {
        setIsLoading(false);
      }
    }
    init();
  }, [currentUser]);

  const loadDocuments = async () => {
    try {
      const docs = await listDocuments();
      setDocuments(docs);
      if (docs.length > 0 && !selectedDoc) {
        setSelectedDoc(docs[0]);
      }
    } catch (err: any) {
      console.error('Error fetching documents:', err);
      setOperationalError({
        message: err.message || 'Unable to retrieve persisted documents from database',
        correlationId: `req-${Math.random().toString(36).substring(2, 10)}`,
      });
    }
  };

  // Load claims, flags, analytics, and summary when selected document changes
  useEffect(() => {
    if (!selectedDoc) return;
    loadDocumentDetails(selectedDoc.id);
  }, [selectedDoc?.id]);

  const loadDocumentDetails = async (docId: string) => {
    try {
      const [claimsData, flagsData] = await Promise.all([
        getDocumentClaims(docId).catch(() => []),
        getDocumentFlags(docId).catch(() => []),
      ]);
      setClaims(claimsData);
      setFlags(flagsData);

      if (claimsData.length > 0) {
        const [analyticsData, summaryData] = await Promise.all([
          getDocumentAnalytics(docId).catch(() => null),
          getDocumentSummary(docId).catch(() => null),
        ]);
        if (analyticsData) setAnalytics(analyticsData.analytics);
        if (summaryData) setSummary(summaryData);
      } else {
        setAnalytics(null);
        setSummary(null);
      }
    } catch (err: any) {
      console.error('Error loading document details:', err);
    }
  };

  const handleSwitchUser = async (persona: UserPersona) => {
    setCurrentUser(persona);
    try {
      await login(persona.email, 'demo1234');
      await loadDocuments();
    } catch (err: any) {
      console.error('Failed switching persona:', err);
      setOperationalError({
        message: `Failed authenticating as ${persona.name}: ${err.message}`,
        correlationId: `req-${Math.random().toString(36).substring(2, 10)}`,
      });
    }
  };

  const pendingFlagsCount = flags.filter(
    (f) => f.resolution_status === 'PENDING'
  ).length;

  const hasBlockingFlags = flags.some(
    (f) => f.severity === 'BLOCKING' && f.resolution_status === 'PENDING'
  );

  return (
    <div className="app-container">
      {/* Persistent Synthetic Demo Banner (BR-07) */}
      <Banner
        tenantName={currentUser.tenant_id === 'tenant-1' ? 'Apex Risk Advisors LLC' : 'Summit Brokerage'}
        providerStatus={providerStatus}
      />

      <div className="app-body">
        {/* Enterprise Vertical Navigation Sidebar */}
        <Sidebar
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          pendingFlagsCount={pendingFlagsCount}
          submissionsCount={submissionsCount}
        />

        {/* Main Viewport Shell */}
        <div className="main-viewport">
          {/* Header with Breadcrumb, Architecture Badges & Persona Switcher */}
          <Header
            currentTab={currentTab}
            currentUser={currentUser}
            onSwitchUser={handleSwitchUser}
            allPersonas={DEFAULT_PERSONAS}
          />

          {/* Operational Error Alert Banner with Correlation ID */}
          {operationalError && (
            <div className="px-8 mt-4 w-full">
              <div className="bg-rose-950/60 border border-rose-800/80 rounded-xl p-4 text-xs text-rose-200 flex items-start justify-between gap-4 shadow-lg">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <div className="font-bold text-white flex items-center gap-2">
                      <span>Operational Service Alert</span>
                      {operationalError.correlationId && (
                        <code className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-900/50 text-rose-300">
                          ID: {operationalError.correlationId}
                        </code>
                      )}
                    </div>
                    <p>{operationalError.message}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      setOperationalError(null);
                      loadDocuments();
                    }}
                    className="px-2.5 py-1 rounded bg-rose-900/60 hover:bg-rose-900 text-rose-200 text-xs font-semibold flex items-center gap-1 transition-all"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry</span>
                  </button>
                  <button
                    onClick={() => setOperationalError(null)}
                    className="p-1 rounded text-rose-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Main Content Workspace */}
          <main className="content-area">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-24 text-slate-400 text-xs gap-3">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
                <span>Connecting to InsureIQ Intelligence Engine...</span>
              </div>
            ) : (
              <>
                {/* 1. Overview Landing Dashboard */}
                {currentTab === 'dashboard' && (
                  <OverviewView
                    documents={documents}
                    analytics={analytics}
                    onSelectDocument={(doc) => {
                      setSelectedDoc(doc);
                      setCurrentTab('workspace');
                    }}
                    onNavigateTab={(tab) => setCurrentTab(tab)}
                    pendingFlagsCount={pendingFlagsCount}
                  />
                )}

                {/* 2. 8-Stage Submission Workspace */}
                {currentTab === 'submissions' && (
                  <SubmissionWorkspaceView
                    onNavigateTab={(tab) => setCurrentTab(tab)}
                    currentUser={currentUser}
                  />
                )}

                {/* 3. Loss Run Intelligence Document Workspace */}
                {currentTab === 'workspace' && (
                  <LossRunWorkspace
                    documents={documents}
                    selectedDoc={selectedDoc}
                    onSelectDocument={(doc) => setSelectedDoc(doc)}
                    onRefreshDocuments={loadDocuments}
                    claims={claims}
                    analytics={analytics}
                    hasBlockingFlags={hasBlockingFlags}
                    onNavigateToReview={() => setCurrentTab('review')}
                    onReloadClaims={() => loadDocumentDetails(selectedDoc?.id || '')}
                  />
                )}

                {/* 4. Human Review & Discrepancy Queue */}
                {currentTab === 'review' && (
                  <ReviewQueue
                    flags={flags}
                    documentId={selectedDoc?.id}
                    onRefreshFlags={() => loadDocumentDetails(selectedDoc?.id || '')}
                    onRefreshClaims={() => loadDocumentDetails(selectedDoc?.id || '')}
                  />
                )}

                {/* Underwriting Narrative Renewal Summary */}
                {currentTab === 'summary' && (
                  <RenewalSummaryView
                    summary={summary}
                    documentFilename={selectedDoc?.filename}
                    onRefreshSummary={() => loadDocumentDetails(selectedDoc?.id || '')}
                  />
                )}

                {/* 5. Carrier Intelligence & Hybrid RAG */}
                {currentTab === 'rag' && <CarrierKnowledgeView />}

                {/* 6. Placement Studio & Decision Support */}
                {currentTab === 'placement' && <PlacementView currentUser={currentUser} />}

                {/* 7. Evaluation Lab & Measurable QA Benchmarks */}
                {currentTab === 'evaluation' && <EvaluationView />}

                {/* 8. LLM Observability & Centralized Token Metrics */}
                {currentTab === 'tokens' && <TokenObservabilityView />}

                {/* 9. Immutable Audit Trail & SHA-256 Hash Chain Lineage */}
                {currentTab === 'audit' && <AuditActivityView />}

                {/* 10. Operational System & Service Health */}
                {currentTab === 'health' && <SystemHealthView />}
              </>
            )}
          </main>

          {/* Footer */}
          <footer className="border-t border-slate-900 bg-slate-950/80 py-3 px-8 flex items-center justify-between text-[11px] text-slate-500">
            <span>InsureIQ P0 Decision Support Platform — Deterministic Financial Mathematics (Python Decimal)</span>
            <div className="flex items-center gap-3">
              <span>Zero Monetary Cost ($0.00)</span>
              <span>•</span>
              <span>Append-Only SHA-256 Audit</span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
};
