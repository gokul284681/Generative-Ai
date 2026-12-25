import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { ContextPanel } from './components/ContextPanel';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import {
  INITIAL_AUDIT_EVENTS,
  INITIAL_BATCHES,
  INITIAL_DOCUMENTS,
  INITIAL_EXCEPTIONS,
  INITIAL_MESSAGES,
  INITIAL_SUBMISSIONS,
  ROLE_NAV_ACCESS,
} from './data/mockData';
import { BatchProcessingScreen } from './screens/BatchProcessingScreen';
import { DocumentWorkspaceScreen } from './screens/DocumentWorkspaceScreen';
import {
  AdminScreen,
  AnalyticsScreen,
  AuditTrailScreen,
  CommunicationScreen,
  RepositoryScreen,
} from './screens/GovernanceScreens';
import { HomeDashboardScreen } from './screens/HomeDashboardScreen';
import { QualityControlScreen } from './screens/QualityControlScreen';
import {
  CreateSubmissionScreen,
  IndividualUploadScreen,
  SubmissionsScreen,
} from './screens/SubmissionsScreen';
import { ApprovalCentreScreen, UnderwritingScreen } from './screens/UnderwritingAndApprovalScreens';
import { AIExceptionsScreen, WorkflowDesignerScreen } from './screens/WorkflowAndAIScreens';
import type {
  AIExceptionItem,
  AuditEvent,
  BatchJob,
  CommunicationMessage,
  DocumentItem,
  ExtractedField,
  NavId,
  Submission,
  SubmissionStatus,
  UserRole,
} from './types/portal';

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [role, setRole] = useState<UserRole>('Document Processor');
  const [activeNav, setActiveNav] = useState<NavId>('home');
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);

  const [submissions, setSubmissions] = useState<Submission[]>(INITIAL_SUBMISSIONS);
  const [documents, setDocuments] = useState<DocumentItem[]>(INITIAL_DOCUMENTS);
  const [batches, setBatches] = useState<BatchJob[]>(INITIAL_BATCHES);
  const [exceptions, setExceptions] = useState<AIExceptionItem[]>(INITIAL_EXCEPTIONS);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>(INITIAL_AUDIT_EVENTS);
  const [messages, setMessages] = useState<CommunicationMessage[]>(INITIAL_MESSAGES);

  const [selectedSubId, setSelectedSubId] = useState<string>(INITIAL_SUBMISSIONS[0].id);
  const [selectedDocId, setSelectedDocId] = useState<string>(INITIAL_DOCUMENTS[0].id);
  const [selectedFieldId, setSelectedFieldId] = useState<string>(INITIAL_DOCUMENTS[0].fields[3].id);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const pushToast = (text: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const logAudit = (
    event: string,
    entity: string,
    previousValue: string,
    newValue: string,
    reason: string
  ) => {
    const entry: AuditEvent = {
      id: `AUD-${Math.floor(99420 + Math.random() * 500)}`,
      timestamp: '2026-12-06 18:40:00 UTC',
      actor: `Active User (${role})`,
      actorRole: role,
      event,
      entity,
      previousValue,
      newValue,
      reason,
      source: 'Web UI',
      correlationId: `tx-${Math.random().toString(16).slice(2, 10)}`,
    };
    setAuditEvents((prev) => [entry, ...prev]);
  };

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    const allowed = ROLE_NAV_ACCESS[nextRole];
    if (!allowed.includes(activeNav)) {
      setActiveNav('home');
    }
    pushToast(`Switched active role to ${nextRole}`);
  };

  const activeSubmission =
    submissions.find((s) => s.id === selectedSubId) ?? submissions[0];

  const handleUpdateSubmissionStatus = (
    subId: string,
    status: SubmissionStatus,
    reason: string
  ) => {
    const prev = submissions.find((s) => s.id === subId);
    setSubmissions((list) =>
      list.map((s) => (s.id === subId ? { ...s, status } : s))
    );
    logAudit(
      `Status -> ${status}`,
      subId,
      prev?.status ?? 'Unknown',
      status,
      reason
    );
    pushToast(`${subId} transitioned to ${status}`);
  };

  const handleUpdateField = (
    docId: string,
    fieldId: string,
    patch: Partial<ExtractedField>,
    auditNote: string
  ) => {
    const targetDoc = documents.find((d) => d.id === docId);
    const targetField = targetDoc?.fields.find((f) => f.id === fieldId);
    setDocuments((prev) =>
      prev.map((d) =>
        d.id !== docId
          ? d
          : {
              ...d,
              fields: d.fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)),
            }
      )
    );
    logAudit(
      patch.value ? 'Field Corrected' : 'Field Reviewed',
      `${targetDoc?.submissionId} / ${docId} / ${targetField?.fieldName}`,
      targetField?.value ?? '',
      patch.value ?? patch.reviewStatus ?? '',
      auditNote
    );
    pushToast(auditNote);
  };

  const badges = {
    submissions: submissions.length,
    exceptions: exceptions.filter((e) => e.status !== 'Resolved').length,
    qc: submissions.filter((s) => s.status === 'QC Review').length,
    approvals: submissions.filter((s) => s.status === 'Referred' || s.status === 'Underwriting Review').length,
    unreadMsgs: messages.filter((m) => m.status === 'Awaiting Response').length,
  };

  const renderScreen = () => {
    switch (activeNav) {
      case 'home':
        return (
          <HomeDashboardScreen
            role={role}
            submissions={submissions}
            exceptions={exceptions}
            onNavigate={setActiveNav}
            onSelectSubmission={(id) => setSelectedSubId(id)}
            onToast={pushToast}
          />
        );
      case 'submissions':
      case 'work-queue':
        return (
          <SubmissionsScreen
            submissions={submissions}
            role={role}
            onSelectSubmission={(id) => {
              setSelectedSubId(id);
              const firstDoc = documents.find((d) => d.submissionId === id);
              if (firstDoc) setSelectedDocId(firstDoc.id);
            }}
            onNavigate={setActiveNav}
            onBulkUpdateStatus={(ids, status) => {
              ids.forEach((id) => handleUpdateSubmissionStatus(id, status, 'Bulk queue update'));
            }}
            onToast={pushToast}
          />
        );
      case 'create-submission':
        return (
          <CreateSubmissionScreen
            existingSubmissions={submissions}
            onCreate={(sub) => {
              setSubmissions((prev) => [sub, ...prev]);
              setSelectedSubId(sub.id);
              logAudit('Submission Created', sub.id, 'None', 'Submitted', 'Registered via portal form');
              pushToast(`Submission ${sub.id} created & queued for AI OCR`);
              setActiveNav('upload');
            }}
            onCancel={() => setActiveNav('submissions')}
          />
        );
      case 'upload':
        return (
          <IndividualUploadScreen
            submission={activeSubmission}
            onNavigate={setActiveNav}
            onToast={pushToast}
          />
        );
      case 'batch':
        return (
          <BatchProcessingScreen
            batches={batches}
            onRetryFailed={(batchId) => {
              setBatches((prev) =>
                prev.map((b) =>
                  b.id !== batchId
                    ? b
                    : {
                        ...b,
                        failed: 0,
                        processed: b.totalFiles,
                        ingestionPct: 100,
                        status: 'Completed',
                      }
                )
              );
              logAudit('Batch Retried', batchId, 'Failed files isolated', 'Re-queued', 'Operator retry');
              pushToast(`Re-queued failed files in ${batchId}`);
            }}
            onCreateBatch={(batch) => {
              setBatches((prev) => [batch, ...prev]);
              logAudit('Batch Created', batch.id, 'None', batch.name, 'ZIP ingestion batch started');
              pushToast(`Batch ${batch.id} started`);
            }}
            onToast={pushToast}
          />
        );
      case 'doc-processing':
        return (
          <DocumentWorkspaceScreen
            role={role}
            submission={activeSubmission}
            documents={documents}
            selectedDocId={selectedDocId}
            selectedFieldId={selectedFieldId}
            onSelectDoc={setSelectedDocId}
            onSelectField={setSelectedFieldId}
            onUpdateField={handleUpdateField}
            onSendToQC={(subId) => handleUpdateSubmissionStatus(subId, 'QC Review', 'Processor sent to QC')}
            onNavigate={setActiveNav}
            onToast={pushToast}
          />
        );
      case 'qc':
        return (
          <QualityControlScreen
            submissions={submissions}
            documents={documents}
            onUpdateSubmissionStatus={handleUpdateSubmissionStatus}
            onJumpToWorkspace={(subId, docId) => {
              setSelectedSubId(subId);
              setSelectedDocId(docId);
              setActiveNav('doc-processing');
            }}
            onNavigate={setActiveNav}
          />
        );
      case 'underwriting':
        return (
          <UnderwritingScreen
            submission={activeSubmission}
            documents={documents}
            onUpdateStatus={handleUpdateSubmissionStatus}
            onNavigate={setActiveNav}
            onJumpToDoc={(docId) => {
              setSelectedDocId(docId);
              setActiveNav('doc-processing');
            }}
          />
        );
      case 'approval':
        return (
          <ApprovalCentreScreen
            role={role}
            submissions={submissions}
            onUpdateStatus={handleUpdateSubmissionStatus}
          />
        );
      case 'workflow-designer':
        return <WorkflowDesignerScreen onToast={pushToast} />;
      case 'ai-exceptions':
        return (
          <AIExceptionsScreen
            exceptions={exceptions}
            onResolveException={(id, action, justification) => {
              setExceptions((prev) =>
                prev.map((e) => (e.id === id ? { ...e, status: action } : e))
              );
              logAudit(`Exception ${action}`, id, 'Open', action, justification);
              pushToast(`${id} marked ${action}`);
            }}
            onInspectDocument={(subId, docId) => {
              setSelectedSubId(subId);
              setSelectedDocId(docId);
              setActiveNav('doc-processing');
            }}
          />
        );
      case 'repository':
        return (
          <RepositoryScreen
            role={role}
            documents={documents}
            onOpenDocument={(subId, docId) => {
              setSelectedSubId(subId);
              setSelectedDocId(docId);
              setActiveNav('doc-processing');
            }}
            onToast={pushToast}
          />
        );
      case 'communication':
        return (
          <CommunicationScreen
            role={role}
            submissions={submissions}
            messages={messages}
            onAddMessage={(msg) => {
              setMessages((prev) => [
                {
                  ...msg,
                  id: `MSG-${Date.now()}`,
                  timestamp: '2026-12-06 18:40 UTC',
                },
                ...prev,
              ]);
              logAudit('Communication Sent', msg.submissionId, 'None', msg.visibility, msg.subject);
              pushToast(`Sent ${msg.visibility} message on ${msg.submissionId}`);
            }}
          />
        );
      case 'analytics':
        return <AnalyticsScreen onToast={pushToast} />;
      case 'audit':
        return <AuditTrailScreen events={auditEvents} onToast={pushToast} />;
      case 'admin':
        return <AdminScreen onToast={pushToast} />;
      default:
        return null;
    }
  };

  return (
    <>
      <AppShell
        role={role}
        onRoleChange={handleRoleChange}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        activeNav={activeNav}
        onNavigate={setActiveNav}
        onOpenSearch={() => setSearchOpen(true)}
        rightPanelOpen={rightPanelOpen}
        onToggleRightPanel={() => setRightPanelOpen((o) => !o)}
        badges={badges}
        contextPanel={
          <ContextPanel
            role={role}
            activeSubmission={activeSubmission}
            messages={messages}
            auditEvents={auditEvents}
            onJumpToEvidence={(docId, fieldId) => {
              setSelectedDocId(docId);
              setSelectedFieldId(fieldId);
              setActiveNav('doc-processing');
            }}
            onNavigate={setActiveNav}
            onAddMessage={(msg) => {
              setMessages((prev) => [
                { ...msg, id: `MSG-${Date.now()}`, timestamp: '2026-12-06 18:40 UTC' },
                ...prev,
              ]);
              pushToast(`Posted ${msg.visibility} note`);
            }}
            onClose={() => setRightPanelOpen(false)}
          />
        }
      >
        {renderScreen()}
      </AppShell>

      {searchOpen && (
        <GlobalSearchModal
          submissions={submissions}
          documents={documents}
          onClose={() => setSearchOpen(false)}
          onSelectSubmission={setSelectedSubId}
          onSelectDocument={setSelectedDocId}
          onNavigate={setActiveNav}
        />
      )}

      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </>
  );
}

export default App;
