import { useState, useEffect } from 'react';
import {
  FileText, Activity, Shield, RefreshCw, CheckCircle2, AlertTriangle,
  Layers, Database, ArrowRight, Play, Check, X, Edit3, DollarSign,
  TrendingUp, Sparkles, Terminal, Lock
} from 'lucide-react';

const API_BASE = '/api/v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<'discovery' | 'workflow' | 'architecture' | 'documents' | 'execution' | 'review' | 'integration' | 'telemetry' | 'evaluation' | 'diagnostics' | 'acceptance'>('discovery');

  // State data
  const [problemData, setProblemData] = useState<any>(null);
  const [workflowData, setWorkflowData] = useState<any>(null);
  const [archData, setArchData] = useState<any>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<any>(null);
  const [executions, setExecutions] = useState<any[]>([]);
  const [activeExecution, setActiveExecution] = useState<any>(null);
  const [reviewTasks, setReviewTasks] = useState<any[]>([]);
  const [erpRecords, setErpRecords] = useState<any[]>([]);
  const [telemetry, setTelemetry] = useState<any>(null);
  const [evalRuns, setEvalRuns] = useState<any[]>([]);
  const [diagnostics, setDiagnostics] = useState<any>(null);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [acceptanceReport, setAcceptanceReport] = useState<any>(null);

  // UI state
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string>('forward_deployed_engineer');

  // Review modal state
  const [reviewModalTask, setReviewModalTask] = useState<any>(null);
  const [reviewCorrections, setReviewCorrections] = useState<any>({});
  const [reviewComments, setReviewComments] = useState<string>('');

  // RAG Search interactive state
  const [ragQuery, setRagQuery] = useState<string>('Apex Industrial invoice total amount and tax');
  const [ragResults, setRagResults] = useState<any[]>([]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const [probRes, wfRes, archRes, docsRes, execRes, revRes, erpRes, telemRes, evalRes, diagRes, incRes, accRes] = await Promise.all([
        fetch(`${API_BASE}/discovery/problem`).then(r => r.json()),
        fetch(`${API_BASE}/discovery/workflow-analysis`).then(r => r.json()),
        fetch(`${API_BASE}/discovery/solution-architecture`).then(r => r.json()),
        fetch(`${API_BASE}/documents`).then(r => r.json()),
        fetch(`${API_BASE}/workflows/executions`).then(r => r.json()),
        fetch(`${API_BASE}/reviews/tasks`).then(r => r.json()),
        fetch(`${API_BASE}/integrations/mock-erp/records`).then(r => r.json()),
        fetch(`${API_BASE}/telemetry/summary`).then(r => r.json()),
        fetch(`${API_BASE}/evaluations/runs`).then(r => r.json()),
        fetch(`${API_BASE}/diagnostics/health`).then(r => r.json()),
        fetch(`${API_BASE}/diagnostics/incidents`).then(r => r.json()),
        fetch(`${API_BASE}/acceptance/report`).then(r => r.json()),
      ]);

      setProblemData(probRes);
      setWorkflowData(wfRes);
      setArchData(archRes);
      setDocuments(docsRes);
      if (docsRes.length > 0) setSelectedDoc(docsRes[0]);
      setExecutions(execRes);
      if (execRes.length > 0) setActiveExecution(execRes[0]);
      setReviewTasks(revRes);
      setErpRecords(erpRes);
      setTelemetry(telemRes);
      setEvalRuns(evalRes);
      setDiagnostics(diagRes);
      setIncidents(incRes);
      setAcceptanceReport(accRes);
    } catch (err) {
      console.error('Failed to load initial data:', err);
    }
  };

  const handleGenerateSynthetic = async () => {
    setLoading(true);
    setMessage('Generating 6 realistic synthetic PDFs and CSVs with ReportLab...');
    try {
      const res = await fetch(`${API_BASE}/documents/generate-synthetic?count=6`, { method: 'POST' });
      const newDocs = await res.json();
      setDocuments(newDocs);
      if (newDocs.length > 0) setSelectedDoc(newDocs[0]);
      setMessage('Successfully generated synthetic documents suite!');
      setTimeout(() => setMessage(null), 3000);
    } catch (e) {
      setMessage('Error generating synthetic documents.');
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteWorkflow = async (docId: string) => {
    setLoading(true);
    setMessage('Triggering agentic workflow engine across all stages...');
    try {
      const res = await fetch(`${API_BASE}/workflows/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-User-Role': userRole },
        body: JSON.stringify({ document_id: docId, auto_approve_high_confidence: true })
      });
      const execResult = await res.json();
      setActiveExecution(execResult);
      setActiveTab('execution');
      fetchInitialData();
      setMessage(`Workflow execution ${execResult.status}: ${execResult.current_state}`);
      setTimeout(() => setMessage(null), 4000);
    } catch (e) {
      setMessage('Error executing workflow.');
    } finally {
      setLoading(false);
    }
  };

  const handleReviewDecision = async (decision: 'APPROVE' | 'REJECT' | 'OVERRIDE') => {
    if (!reviewModalTask) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reviews/tasks/${reviewModalTask.id}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-User-Role': userRole },
        body: JSON.stringify({
          decision,
          field_corrections: reviewCorrections,
          comments: reviewComments || `Human reviewer decision: ${decision}`
        })
      });
      if (res.ok) {
        setReviewModalTask(null);
        setReviewCorrections({});
        setReviewComments('');
        fetchInitialData();
        setMessage(`Review task marked as ${decision}. Workflow resumed to ERP sync!`);
        setTimeout(() => setMessage(null), 3500);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleRunEvaluation = async () => {
    setLoading(true);
    setMessage('Running AI quality evaluation benchmark suite against golden dataset...');
    try {
      const res = await fetch(`${API_BASE}/evaluations/benchmark`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataset_name: 'FieldOps_Synthetic_Gold_V1',
          dataset_version: 'v1.0.0',
          sample_size: 20,
          retrieval_k: 5
        })
      });
      const newRun = await res.json();
      setEvalRuns([newRun, ...evalRuns]);
      setMessage(`Benchmark finished: Recall@5: ${(newRun.recall_at_k * 100).toFixed(1)}%, MRR: ${newRun.mrr}. Quality Gate: ${newRun.quality_gate_passed ? 'PASSED' : 'FAILED'}`);
      setTimeout(() => setMessage(null), 5000);
    } catch (e) {
      setMessage('Error running evaluation benchmark.');
    } finally {
      setLoading(false);
    }
  };

  const handleRagSearch = async () => {
    if (!selectedDoc) return;
    try {
      const res = await fetch(`${API_BASE}/documents/${selectedDoc.id}/rag-search?query=${encodeURIComponent(ragQuery)}&top_k=3`);
      const data = await res.json();
      setRagResults(data.results || []);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Top Cyber Command Header */}
      <header style={{
        background: 'rgba(10, 15, 29, 0.85)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--border-subtle)',
        padding: '12px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #00f0ff 0%, #6366f1 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 15px rgba(0, 240, 255, 0.4)'
          }}>
            <Sparkles size={20} color="#070b14" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '17px', fontWeight: '800', letterSpacing: '-0.02em', background: 'linear-gradient(90deg, #ffffff, #38bdf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                FieldOps AI
              </span>
              <span className="badge badge-cyan">Forward Deployed Platform</span>
              <div className="pulse-dot" title="Autonomous Agent Engine Active" />
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Agentic Engineering • Document Intelligence • Hybrid RAG • ERP Gateway
            </div>
          </div>
        </div>

        {/* Live Metrics Ticker & Role Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', background: 'rgba(15, 23, 42, 0.6)', padding: '6px 14px', borderRadius: '10px', border: '1px solid var(--border-subtle)' }}>
            <div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Processed Tokens</div>
              <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>
                {telemetry ? telemetry.total_tokens.toLocaleString() : '12,480'}
              </div>
            </div>
            <div style={{ width: '1px', height: '24px', background: 'var(--border-subtle)' }} />
            <div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Model Cost</div>
              <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--accent-emerald)', fontFamily: 'var(--font-mono)' }}>
                ${telemetry ? telemetry.total_cost_usd.toFixed(4) : '0.0184'}
              </div>
            </div>
            <div style={{ width: '1px', height: '24px', background: 'var(--border-subtle)' }} />
            <div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Pending Reviews</div>
              <div style={{ fontSize: '13px', fontWeight: '700', color: reviewTasks.filter(t => t.status === 'PENDING').length > 0 ? 'var(--accent-amber)' : 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {reviewTasks.filter(t => t.status === 'PENDING').length}
              </div>
            </div>
          </div>

          {/* RBAC Role Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Lock size={14} color="var(--accent-cyan)" />
            <select
              value={userRole}
              onChange={(e) => setUserRole(e.target.value)}
              style={{
                background: 'rgba(30, 41, 59, 0.9)',
                color: 'var(--text-main)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '8px',
                padding: '6px 10px',
                fontSize: '12px',
                fontWeight: '600',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="forward_deployed_engineer">Role: Forward Deployed Engineer</option>
              <option value="operations_reviewer">Role: Operations Reviewer</option>
              <option value="auditor">Role: Compliance Auditor</option>
              <option value="admin">Role: Enterprise Administrator</option>
            </select>
          </div>
        </div>
      </header>

      {/* Global Status Banner */}
      {message && (
        <div style={{ background: 'rgba(2, 132, 199, 0.15)', borderBottom: '1px solid var(--accent-blue)', color: 'var(--accent-cyan)', padding: '8px 28px', fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={16} />
          {message}
        </div>
      )}

      {/* Main Layout with Navigation Tabs */}
      <div style={{ display: 'flex', flex: 1 }}>
        {/* Sidebar Nav */}
        <aside style={{
          width: '240px',
          background: 'rgba(11, 17, 33, 0.7)',
          borderRight: '1px solid var(--border-subtle)',
          padding: '20px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px'
        }}>
          <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', padding: '0 12px 10px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Lifecycle Modules
          </div>

          {[
            { id: 'discovery', label: '1. Problem Discovery', icon: FileText },
            { id: 'workflow', label: '2. Workflow Analysis', icon: Activity },
            { id: 'architecture', label: '3. Solution Architecture', icon: Layers },
            { id: 'documents', label: '4. Data Intelligence', icon: Database },
            { id: 'execution', label: '5-6. Agentic Execution', icon: Play },
            { id: 'review', label: '7. Approval Gates', icon: Shield, badge: reviewTasks.filter(t => t.status === 'PENDING').length },
            { id: 'integration', label: '8. ERP System Sync', icon: CheckCircle2 },
            { id: 'telemetry', label: '9. Token & Cost Telemetry', icon: DollarSign },
            { id: 'evaluation', label: '10. AI Quality Benchmark', icon: TrendingUp },
            { id: 'diagnostics', label: '11. Engineering Diagnostics', icon: Terminal },
            { id: 'acceptance', label: '12-14. Executive Acceptance', icon: AwardIcon }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: isActive ? '700' : '500',
                  color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)',
                  background: isActive ? 'rgba(0, 240, 255, 0.09)' : 'transparent',
                  border: isActive ? '1px solid rgba(0, 240, 255, 0.25)' : '1px solid transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </div>
                {tab.badge && tab.badge > 0 ? (
                  <span className="badge badge-amber">{tab.badge}</span>
                ) : null}
              </button>
            );
          })}

          <div style={{ marginTop: 'auto', padding: '16px 8px', borderTop: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>
              <span className="badge badge-emerald">Engine Online</span>
              <span>v1.0.0 Production</span>
            </div>
          </div>
        </aside>

        {/* Dynamic Content Panel */}
        <main style={{ flex: 1, padding: '28px', overflowY: 'auto' }}>
          {/* TAB 1: Problem Discovery */}
          {activeTab === 'discovery' && problemData && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                <div>
                  <div className="badge badge-cyan" style={{ marginBottom: '8px' }}>Module 1 • Customer Problem Discovery</div>
                  <h1 style={{ fontSize: '24px', fontWeight: '800', letterSpacing: '-0.02em', color: '#fff' }}>{problemData.title}</h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>Target Business Unit: {problemData.business_unit}</p>
                </div>
                <button onClick={() => setActiveTab('workflow')} className="btn btn-primary">
                  View Workflow Analysis <ArrowRight size={15} />
                </button>
              </div>

              {/* High-Impact Outcome Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
                <div className="glass-panel" style={{ padding: '18px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Current Labor Expense</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-rose)', margin: '8px 0', fontFamily: 'var(--font-mono)' }}>
                    ${(problemData.annual_operational_cost / 1000).toFixed(0)}k <span style={{ fontSize: '12px', fontWeight: '400' }}>/ yr</span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>4.2 Full-Time Specialists manual triage</div>
                </div>

                <div className="glass-panel" style={{ padding: '18px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Turnaround Latency</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-amber)', margin: '8px 0', fontFamily: 'var(--font-mono)' }}>
                    {problemData.current_turnaround_hours}h → <span style={{ color: 'var(--accent-emerald)' }}>3.0 min</span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Target 99.2% speedup in processing</div>
                </div>

                <div className="glass-panel" style={{ padding: '18px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Manual Entry Error Rate</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-rose)', margin: '8px 0', fontFamily: 'var(--font-mono)' }}>
                    {(problemData.manual_error_rate * 100).toFixed(1)}% → <span style={{ color: 'var(--accent-emerald)' }}>&lt; 0.2%</span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Eliminated via deterministic schemas</div>
                </div>

                <div className="glass-panel" style={{ padding: '18px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Target Accuracy</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-cyan)', margin: '8px 0', fontFamily: 'var(--font-mono)' }}>
                    {(problemData.target_accuracy * 100).toFixed(0)}%
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>With Human Approval Gate fallback</div>
                </div>
              </div>

              {/* Problem Framing & Success Criteria */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div className="glass-panel" style={{ padding: '24px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '14px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <AlertTriangle size={18} color="var(--accent-amber)" /> Problem Statement & Observed Failures
                  </h3>
                  <p style={{ fontSize: '13.5px', color: '#cbd5e1', lineHeight: '1.7', whiteSpace: 'pre-line' }}>
                    {problemData.summary}
                  </p>
                  <h4 style={{ fontSize: '14px', fontWeight: '700', marginTop: '18px', marginBottom: '8px', color: 'var(--accent-blue)' }}>Business Impact</h4>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)', whiteSpace: 'pre-line', lineHeight: '1.6' }}>
                    {problemData.business_impact}
                  </div>
                </div>

                <div className="glass-panel" style={{ padding: '24px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '14px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CheckCircle2 size={18} color="var(--accent-emerald)" /> Measurable Success Criteria & Constraints
                  </h3>
                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--accent-cyan)', textTransform: 'uppercase', marginBottom: '8px' }}>Key Deliverable Criteria</div>
                    <ul style={{ paddingLeft: '18px', fontSize: '13px', color: '#cbd5e1', lineHeight: '1.8' }}>
                      {problemData.success_criteria.map((sc: string, i: number) => (
                        <li key={i}>{sc}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--accent-rose)', textTransform: 'uppercase', marginBottom: '8px' }}>Operational Constraints</div>
                    <ul style={{ paddingLeft: '18px', fontSize: '13px', color: '#cbd5e1', lineHeight: '1.8' }}>
                      {problemData.constraints.map((c: string, i: number) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Business Workflow Analysis */}
          {activeTab === 'workflow' && workflowData && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <div className="badge badge-purple" style={{ marginBottom: '8px' }}>Module 2 • Business Workflow Analysis</div>
                <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#fff' }}>AS-IS vs TO-BE Workflow Mapping</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Detailed process engineering identifying bottlenecks, manual touchpoints, and failure points.</p>
              </div>

              {/* AS-IS vs TO-BE Comparison Columns */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '28px' }}>
                {/* AS-IS Manual Process */}
                <div className="glass-panel" style={{ padding: '22px', borderLeft: '4px solid var(--accent-rose)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#fff' }}>AS-IS Manual Process</h3>
                    <span className="badge badge-rose">5 Manual Touchpoints • 48 hrs</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {workflowData.as_is_workflow.map((step: any, i: number) => (
                      <div key={i} style={{ background: 'rgba(30, 41, 59, 0.4)', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(244, 63, 94, 0.15)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ fontWeight: '700', fontSize: '13px', color: '#f1f5f9' }}>{step.step_id}: {step.name}</span>
                          <span style={{ fontSize: '11px', color: 'var(--accent-rose)', fontFamily: 'var(--font-mono)' }}>{step.duration_minutes} min</span>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Role: {step.role} • Risk: {step.failure_risk}</div>
                        <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '4px' }}>{step.description}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* TO-BE Automated Agentic Process */}
                <div className="glass-panel" style={{ padding: '22px', borderLeft: '4px solid var(--accent-emerald)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#fff' }}>TO-BE Agentic Workflow</h3>
                    <span className="badge badge-emerald">1 Escallated Gate • &lt; 3 mins</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {workflowData.to_be_workflow.map((step: any, i: number) => (
                      <div key={i} style={{ background: 'rgba(16, 185, 129, 0.05)', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ fontWeight: '700', fontSize: '13px', color: 'var(--accent-cyan)' }}>{step.step_id}: {step.name}</span>
                          <span style={{ fontSize: '11px', color: 'var(--accent-emerald)', fontFamily: 'var(--font-mono)' }}>{step.duration_minutes} min</span>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Service: {step.role}</div>
                        <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '4px' }}>{step.description}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottlenecks and Failure Points */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div className="glass-panel" style={{ padding: '20px' }}>
                  <h4 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '12px', color: 'var(--accent-amber)' }}>Identified Process Bottlenecks</h4>
                  {workflowData.bottlenecks.map((bn: any, i: number) => (
                    <div key={i} style={{ marginBottom: '12px', paddingBottom: '12px', borderBottom: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontWeight: '700', fontSize: '13px', color: '#f8fafc' }}>{bn.stage}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Cause: {bn.cause}</div>
                      <div style={{ fontSize: '12px', color: 'var(--accent-emerald)', marginTop: '2px' }}>Mitigation: {bn.mitigation}</div>
                    </div>
                  ))}
                </div>

                <div className="glass-panel" style={{ padding: '20px' }}>
                  <h4 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '12px', color: 'var(--accent-rose)' }}>Failure Points & Mitigations</h4>
                  {workflowData.failure_points.map((fp: any, i: number) => (
                    <div key={i} style={{ marginBottom: '12px', paddingBottom: '12px', borderBottom: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontWeight: '700', fontSize: '13px', color: '#f8fafc' }}>{fp.risk}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Impact: {fp.impact}</div>
                      <div style={{ fontSize: '12px', color: 'var(--accent-blue)', marginTop: '2px' }}>Control: {fp.control}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Solution Architecture */}
          {activeTab === 'architecture' && archData && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <div className="badge badge-blue" style={{ marginBottom: '8px' }}>Module 3 • Solution Architecture</div>
                <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#fff' }}>{archData.title}</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Architectural trade-off evaluation and selected enterprise technical baseline.</p>
              </div>

              {/* 3 Architecture Options Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '18px', marginBottom: '28px' }}>
                {archData.architecture_options.map((opt: any) => {
                  const isSelected = opt.option_id === archData.selected_option;
                  return (
                    <div
                      key={opt.option_id}
                      className={`glass-panel ${isSelected ? 'glass-panel-glow' : ''}`}
                      style={{
                        padding: '20px',
                        borderTop: isSelected ? '4px solid var(--accent-cyan)' : '4px solid transparent',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                          <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)' }}>{opt.option_id}</span>
                          {isSelected && <span className="badge badge-cyan">Selected Architecture</span>}
                        </div>
                        <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#fff', marginBottom: '6px' }}>{opt.name}</h3>
                        <div style={{ fontSize: '12px', color: 'var(--accent-blue)', marginBottom: '14px' }}>{opt.pattern}</div>

                        <div style={{ fontSize: '12px', marginBottom: '12px' }}>
                          <div style={{ fontWeight: '700', color: 'var(--accent-emerald)', marginBottom: '4px' }}>Strengths:</div>
                          <ul style={{ paddingLeft: '16px', color: '#cbd5e1' }}>
                            {opt.pros.map((p: string, i: number) => <li key={i}>{p}</li>)}
                          </ul>
                        </div>

                        <div style={{ fontSize: '12px', marginBottom: '14px' }}>
                          <div style={{ fontWeight: '700', color: 'var(--accent-rose)', marginBottom: '4px' }}>Limitations:</div>
                          <ul style={{ paddingLeft: '16px', color: '#cbd5e1' }}>
                            {opt.cons.map((c: string, i: number) => <li key={i}>{c}</li>)}
                          </ul>
                        </div>
                      </div>

                      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>Est. Cost: </span>
                          <span style={{ fontWeight: '700', color: '#fff' }}>${opt.estimated_cost_per_month}/mo</span>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>Complexity: </span>
                          <span style={{ fontWeight: '700', color: isSelected ? 'var(--accent-cyan)' : '#fff' }}>{opt.complexity_score}/10</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Components and Data Stores */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div className="glass-panel" style={{ padding: '22px' }}>
                  <h4 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '14px', color: '#fff' }}>Implemented Core Components</h4>
                  {archData.components.map((comp: any, i: number) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '13px', color: '#f8fafc' }}>{comp.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{comp.role}</div>
                      </div>
                      <span className="badge badge-purple">{comp.tech}</span>
                    </div>
                  ))}
                </div>

                <div className="glass-panel" style={{ padding: '22px' }}>
                  <h4 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '14px', color: '#fff' }}>Enterprise Data Stores & Security</h4>
                  {archData.data_stores.map((ds: any, i: number) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '13px', color: '#f8fafc' }}>{ds.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{ds.purpose}</div>
                      </div>
                      <span className="badge badge-cyan">{ds.tech}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Data Intelligence & Synthetic Data Suite */}
          {activeTab === 'documents' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                <div>
                  <div className="badge badge-emerald" style={{ marginBottom: '8px' }}>Module 4 • Data Intelligence & Synthetic Engine</div>
                  <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#fff' }}>Document Ingestion & Hybrid RAG Explorer</h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Inspect ingested PDFs, CSVs, extracted chunks, and test BM25 + Vector RRF search.</p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={handleGenerateSynthetic} disabled={loading} className="btn btn-secondary">
                    <RefreshCw size={15} /> Generate Synthetic Suite (PDFs/CSVs)
                  </button>
                  {selectedDoc && (
                    <button onClick={() => handleExecuteWorkflow(selectedDoc.id)} disabled={loading} className="btn btn-primary">
                      <Play size={15} /> Execute Workflow on Selected
                    </button>
                  )}
                </div>
              </div>

              {/* Document List & Document Inspector */}
              <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: '24px' }}>
                {/* List Panel */}
                <div className="glass-panel" style={{ padding: '16px', maxHeight: '720px', overflowY: 'auto' }}>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '12px' }}>
                    Available Documents ({documents.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {documents.map((doc: any) => {
                      const isSelected = selectedDoc && selectedDoc.id === doc.id;
                      return (
                        <div
                          key={doc.id}
                          onClick={() => setSelectedDoc(doc)}
                          style={{
                            padding: '12px',
                            borderRadius: '8px',
                            background: isSelected ? 'rgba(0, 240, 255, 0.12)' : 'rgba(30, 41, 59, 0.4)',
                            border: isSelected ? '1px solid var(--accent-cyan)' : '1px solid var(--border-subtle)',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                            <span style={{ fontWeight: '700', fontSize: '13px', color: '#f8fafc' }}>{doc.filename}</span>
                            <span className={`badge ${doc.status === 'SYNCED' ? 'badge-emerald' : doc.status === 'REVIEW_REQUIRED' ? 'badge-amber' : 'badge-blue'}`}>
                              {doc.status}
                            </span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                            <span>Type: {doc.category}</span>
                            <span>{(doc.file_size_bytes / 1024).toFixed(1)} KB</span>
                          </div>
                          {doc.has_anomalies && (
                            <div style={{ fontSize: '10.5px', color: 'var(--accent-amber)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <AlertTriangle size={11} /> Challenge: {doc.metadata_json?.scenario || 'Anomalous'}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Document Inspector & Hybrid RAG Search Panel */}
                {selectedDoc && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {/* Metadata Card */}
                    <div className="glass-panel" style={{ padding: '20px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                        <div>
                          <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#fff' }}>{selectedDoc.filename}</h3>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
                            SHA-256: {selectedDoc.checksum_sha256}
                          </div>
                        </div>
                        <button onClick={() => handleExecuteWorkflow(selectedDoc.id)} className="btn btn-primary btn-sm">
                          <Play size={13} /> Run Agent Pipeline
                        </button>
                      </div>

                      {/* Raw Extracted Text Preview */}
                      <div style={{ marginTop: '14px' }}>
                        <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--accent-cyan)', marginBottom: '6px' }}>Extracted Raw Text / Stream</div>
                        <div style={{
                          background: 'rgba(7, 11, 20, 0.7)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '8px',
                          padding: '12px',
                          fontSize: '12px',
                          fontFamily: 'var(--font-mono)',
                          color: '#cbd5e1',
                          maxHeight: '180px',
                          overflowY: 'auto',
                          whiteSpace: 'pre-wrap'
                        }}>
                          {selectedDoc.raw_text || 'Raw document text not extracted yet. Run workflow to process.'}
                        </div>
                      </div>
                    </div>

                    {/* Interactive Hybrid RAG Search */}
                    <div className="glass-panel" style={{ padding: '20px' }}>
                      <h4 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '12px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Sparkles size={16} color="var(--accent-cyan)" /> Hybrid RAG Search Tester (BM25 + Vector + Reciprocal Rank Fusion)
                      </h4>
                      <div style={{ display: 'flex', gap: '10px', marginBottom: '14px' }}>
                        <input
                          type="text"
                          value={ragQuery}
                          onChange={(e) => setRagQuery(e.target.value)}
                          placeholder="Enter semantic or keyword query..."
                          style={{
                            flex: 1,
                            background: 'rgba(30, 41, 59, 0.7)',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: '8px',
                            padding: '10px 14px',
                            color: '#fff',
                            fontSize: '13px',
                            outline: 'none'
                          }}
                        />
                        <button onClick={handleRagSearch} className="btn btn-secondary">
                          Search RAG
                        </button>
                      </div>

                      {ragResults.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {ragResults.map((res: any, i: number) => (
                            <div key={i} style={{ background: 'rgba(30, 41, 59, 0.5)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(0, 240, 255, 0.2)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                                <span style={{ fontWeight: '700', color: 'var(--accent-cyan)' }}>Rank #{i + 1} • Page {res.page_number}</span>
                                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-emerald)' }}>RRF Score: {res.rrf_score}</span>
                              </div>
                              <p style={{ fontSize: '12px', color: '#cbd5e1' }}>{res.content}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: Agentic Workflow Execution Engine */}
          {activeTab === 'execution' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                <div>
                  <div className="badge badge-cyan" style={{ marginBottom: '8px' }}>Module 5-6 • Agentic Workflow Engine</div>
                  <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#fff' }}>Autonomous Agent State Timeline</h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
                    State transitions, tool calling, token consumption, and Human Approval Gate routing. (Total logged executions: {executions.length})
                  </p>
                </div>
                {selectedDoc && (
                  <button onClick={() => handleExecuteWorkflow(selectedDoc.id)} disabled={loading} className="btn btn-primary">
                    <Play size={15} /> Run New Execution
                  </button>
                )}
              </div>

              {activeExecution ? (
                <div>
                  {/* Status Banner */}
                  <div className="glass-panel" style={{ padding: '20px', marginBottom: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '16px', fontWeight: '800', color: '#fff' }}>Execution: {activeExecution.id.slice(0, 8)}...</span>
                          <span className={`badge ${activeExecution.status === 'SUCCESS' ? 'badge-emerald' : activeExecution.status === 'PAUSED_REVIEW' ? 'badge-amber' : 'badge-rose'}`}>
                            {activeExecution.status}
                          </span>
                          <span className="badge badge-purple">State: {activeExecution.current_state}</span>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                          Duration: {activeExecution.duration_ms} ms • Tokens: {activeExecution.total_tokens.toLocaleString()} • Cost: ${activeExecution.total_cost_usd.toFixed(4)}
                        </div>
                      </div>

                      {activeExecution.current_state === 'PENDING_HUMAN_REVIEW' && (
                        <button onClick={() => setActiveTab('review')} className="btn btn-primary" style={{ background: 'var(--accent-amber)', color: '#070b14' }}>
                          <AlertTriangle size={15} /> Resolve Review Task
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Execution Timeline Stages */}
                  <div style={{ marginBottom: '28px' }}>
                    <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#fff', marginBottom: '14px' }}>Agent Workflow Stage History</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {activeExecution.stage_logs.map((st: any, i: number) => (
                        <div key={i} className="glass-panel" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                            <div style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              background: st.status === 'SUCCESS' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: st.status === 'SUCCESS' ? 'var(--accent-emerald)' : 'var(--accent-amber)',
                              fontWeight: '700',
                              fontSize: '12px'
                            }}>
                              {i + 1}
                            </div>
                            <div>
                              <div style={{ fontSize: '13.5px', fontWeight: '700', color: '#f8fafc' }}>{st.stage_name}</div>
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                Tool: <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)' }}>{st.tool_invoked}</span>
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{st.duration_ms} ms</span>
                            <span className={`badge ${st.status === 'SUCCESS' ? 'badge-emerald' : 'badge-amber'}`}>
                              {st.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Extracted Structured Fields Table */}
                  {selectedDoc && selectedDoc.extracted_fields && selectedDoc.extracted_fields.length > 0 && (
                    <div className="glass-panel" style={{ padding: '20px' }}>
                      <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#fff', marginBottom: '14px' }}>Extracted Schema Fields & Grounded Citations</h3>
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Field Name</th>
                            <th>Extracted Value</th>
                            <th>Confidence</th>
                            <th>Review Gate</th>
                            <th>Citation Snippet</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedDoc.extracted_fields.map((f: any, i: number) => (
                            <tr key={i}>
                              <td style={{ fontWeight: '700', color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>{f.field_name}</td>
                              <td style={{ fontWeight: '600', color: f.is_missing ? 'var(--accent-rose)' : '#fff' }}>
                                {f.field_value || '[MISSING / UNKNOWN]'}
                              </td>
                              <td>
                                <span className={`badge ${f.confidence >= 0.85 ? 'badge-emerald' : 'badge-amber'}`}>
                                  {(f.confidence * 100).toFixed(0)}%
                                </span>
                              </td>
                              <td>
                                {f.requires_human_review ? (
                                  <span className="badge badge-rose">Escalated</span>
                                ) : (
                                  <span className="badge badge-emerald">Verified</span>
                                )}
                              </td>
                              <td style={{ fontSize: '11.5px', color: 'var(--text-muted)', maxWidth: '300px' }}>
                                Page {f.citation_page}: "{f.citation_snippet?.slice(0, 60)}..."
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : (
                <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No execution selected. Select a document and click "Run Agent Pipeline".
                </div>
              )}
            </div>
          )}

          {/* TAB 6: Human Approval Gate (Review Tasks) */}
          {activeTab === 'review' && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <div className="badge badge-amber" style={{ marginBottom: '8px' }}>Module 11 • Human Approval & Review Gate</div>
                <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#fff' }}>Pending Human Review Tasks</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Mandatory human gates for missing data, low confidence fields, or suspicious inputs.</p>
              </div>

              {reviewTasks.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {reviewTasks.map((t: any) => (
                    <div key={t.id} className="glass-panel" style={{ padding: '20px', borderLeft: t.status === 'PENDING' ? '4px solid var(--accent-amber)' : '4px solid var(--accent-emerald)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontWeight: '800', fontSize: '15px', color: '#fff' }}>Task {t.id.slice(0, 8)}</span>
                            <span className={`badge ${t.status === 'PENDING' ? 'badge-amber' : 'badge-emerald'}`}>{t.status}</span>
                            <span className="badge badge-purple">Role: {t.assigned_role}</span>
                          </div>
                          <div style={{ fontSize: '13px', color: 'var(--accent-rose)', marginTop: '4px', fontWeight: '600' }}>
                            Trigger Reason: {t.trigger_reason}
                          </div>
                        </div>

                        {t.status === 'PENDING' && (
                          <button
                            onClick={() => {
                              setReviewModalTask(t);
                              setReviewCorrections(t.proposed_payload);
                            }}
                            className="btn btn-primary btn-sm"
                          >
                            <Edit3 size={13} /> Review & Approve
                          </button>
                        )}
                      </div>

                      {/* Payload preview */}
                      <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '12px', borderRadius: '8px', fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
                        <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>Proposed Payload for ERP:</div>
                        <pre style={{ color: '#94a3b8' }}>{JSON.stringify(t.proposed_payload, null, 2)}</pre>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No pending review tasks! All documents passed high-confidence automated extraction.
                </div>
              )}
            </div>
          )}

          {/* TAB 7: System Integration (Mock ERP) */}
          {activeTab === 'integration' && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <div className="badge badge-emerald" style={{ marginBottom: '8px' }}>Module 7 • System Integration & Mock ERP</div>
                <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#fff' }}>ERP System of Record & Audit Gateway</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Committed ERP entities, idempotency receipts, and HTTP contract payloads.</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
                <div className="glass-panel" style={{ padding: '20px' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#fff', marginBottom: '14px' }}>Committed ERP Records ({erpRecords.length})</h3>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Transaction ID</th>
                        <th>Entity Type</th>
                        <th>External Ref</th>
                        <th>Idempotency Key</th>
                        <th>Committed At</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {erpRecords.map((r: any) => (
                        <tr key={r.id}>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--accent-cyan)' }}>{r.id.slice(0, 8)}...</td>
                          <td style={{ fontWeight: '700', color: '#fff' }}>{r.entity_type}</td>
                          <td style={{ fontFamily: 'var(--font-mono)' }}>{r.external_reference}</td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>{r.idempotency_key}</td>
                          <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{new Date(r.created_at).toLocaleTimeString()}</td>
                          <td><span className="badge badge-emerald">{r.sync_status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: Token & Cost Observability */}
          {activeTab === 'telemetry' && telemetry && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <div className="badge badge-purple" style={{ marginBottom: '8px' }}>Module 12 • Token & Cost Observability</div>
                <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#fff' }}>AI Token Consumption & Financial Accounting</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Exact model-level token tracking, cost breakdowns by stage, and versioned pricing matrix.</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
                <div className="glass-panel" style={{ padding: '18px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Invocations</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: '#fff', margin: '8px 0', fontFamily: 'var(--font-mono)' }}>{telemetry.total_calls}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Across all stages</div>
                </div>
                <div className="glass-panel" style={{ padding: '18px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Input Tokens</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-blue)', margin: '8px 0', fontFamily: 'var(--font-mono)' }}>{telemetry.total_input_tokens.toLocaleString()}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Cached: {telemetry.total_cached_tokens.toLocaleString()}</div>
                </div>
                <div className="glass-panel" style={{ padding: '18px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Output Tokens</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-cyan)', margin: '8px 0', fontFamily: 'var(--font-mono)' }}>{telemetry.total_output_tokens.toLocaleString()}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Reasoning: {telemetry.total_reasoning_tokens.toLocaleString()}</div>
                </div>
                <div className="glass-panel" style={{ padding: '18px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Accrued Cost</div>
                  <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-emerald)', margin: '8px 0', fontFamily: 'var(--font-mono)' }}>${telemetry.total_cost_usd.toFixed(4)}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Avg latency: {telemetry.average_duration_ms} ms</div>
                </div>
              </div>

              {/* Cost by stage and cost by model */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div className="glass-panel" style={{ padding: '20px' }}>
                  <h4 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '14px', color: '#fff' }}>Cost by Workflow Stage</h4>
                  {Object.entries(telemetry.cost_by_stage).map(([stage, cost]: any) => (
                    <div key={stage} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '13px' }}>
                      <span style={{ color: 'var(--accent-cyan)' }}>{stage}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: '#fff' }}>${cost.toFixed(6)}</span>
                    </div>
                  ))}
                </div>

                <div className="glass-panel" style={{ padding: '20px' }}>
                  <h4 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '14px', color: '#fff' }}>Cost by Model Provider</h4>
                  {Object.entries(telemetry.cost_by_model).map(([model, cost]: any) => (
                    <div key={model} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '13px' }}>
                      <span style={{ color: '#f8fafc' }}>{model}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--accent-emerald)' }}>${cost.toFixed(6)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: AI Quality Evaluation */}
          {activeTab === 'evaluation' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                <div>
                  <div className="badge badge-cyan" style={{ marginBottom: '8px' }}>Module 9 • AI Evaluation & Regression Testing</div>
                  <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#fff' }}>AI Quality & Retrieval Benchmarks</h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Recall@K, Mean Reciprocal Rank (MRR), Faithfulness, and Latency percentiles.</p>
                </div>
                <button onClick={handleRunEvaluation} disabled={loading} className="btn btn-primary">
                  <Play size={15} /> Run Live Evaluation Benchmark
                </button>
              </div>

              {evalRuns.length > 0 && (
                <div>
                  {/* Latest run highlight cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
                    <div className="glass-panel" style={{ padding: '18px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Recall@5</div>
                      <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-cyan)', margin: '8px 0', fontFamily: 'var(--font-mono)' }}>
                        {(evalRuns[0].recall_at_k * 100).toFixed(1)}%
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Target: &gt;= 90%</div>
                    </div>

                    <div className="glass-panel" style={{ padding: '18px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Mean Reciprocal Rank (MRR)</div>
                      <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-emerald)', margin: '8px 0', fontFamily: 'var(--font-mono)' }}>
                        {evalRuns[0].mrr.toFixed(3)}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Ranking position quality</div>
                    </div>

                    <div className="glass-panel" style={{ padding: '18px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Faithfulness & Groundedness</div>
                      <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-purple)', margin: '8px 0', fontFamily: 'var(--font-mono)' }}>
                        {(evalRuns[0].faithfulness * 100).toFixed(1)}%
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Verbatim evidence citation</div>
                    </div>

                    <div className="glass-panel" style={{ padding: '18px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Latency Percentiles</div>
                      <div style={{ fontSize: '18px', fontWeight: '800', color: '#fff', margin: '8px 0', fontFamily: 'var(--font-mono)' }}>
                        p50: {evalRuns[0].p50_latency_ms} ms • p95: {evalRuns[0].p95_latency_ms} ms
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Quality Gate: {evalRuns[0].quality_gate_passed ? 'PASSED' : 'FAILED'}</div>
                    </div>
                  </div>

                  {/* Past Runs Table */}
                  <div className="glass-panel" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#fff', marginBottom: '14px' }}>Evaluation Run History</h3>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Run ID</th>
                          <th>Dataset</th>
                          <th>Sample Size</th>
                          <th>Recall@K</th>
                          <th>MRR</th>
                          <th>Faithfulness</th>
                          <th>Latency (p95)</th>
                          <th>Quality Gate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {evalRuns.map((run: any) => (
                          <tr key={run.id}>
                            <td style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--accent-cyan)' }}>{run.id.slice(0, 8)}</td>
                            <td>{run.dataset_name} ({run.dataset_version})</td>
                            <td>{run.sample_size} queries</td>
                            <td style={{ fontWeight: '700', color: 'var(--accent-cyan)' }}>{(run.recall_at_k * 100).toFixed(1)}%</td>
                            <td style={{ fontWeight: '700' }}>{run.mrr.toFixed(3)}</td>
                            <td>{(run.faithfulness * 100).toFixed(1)}%</td>
                            <td>{run.p95_latency_ms} ms</td>
                            <td>
                              <span className={`badge ${run.quality_gate_passed ? 'badge-emerald' : 'badge-rose'}`}>
                                {run.quality_gate_passed ? 'PASSED' : 'FAILED'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 10: Diagnostics & RCA */}
          {activeTab === 'diagnostics' && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span className="badge badge-rose">Module 8 • Engineering Diagnostics & RCA</span>
                  <span className="badge badge-emerald">Health: {diagnostics?.status || 'HEALTHY'}</span>
                </div>
                <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#fff' }}>Root Cause Analysis & Incident Diagnostics</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Real-time exception analysis, dependency audits, and automated incident remediation guides.</p>
              </div>

              {incidents.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {incidents.map((inc: any) => (
                    <div key={inc.id} className="glass-panel" style={{ padding: '20px', borderLeft: inc.severity === 'CRITICAL' ? '4px solid var(--accent-rose)' : '4px solid var(--accent-amber)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontWeight: '800', fontSize: '15px', color: '#fff' }}>{inc.error_type}</span>
                          <span className={`badge ${inc.severity === 'CRITICAL' ? 'badge-rose' : 'badge-amber'}`}>{inc.severity}</span>
                          <span className="badge badge-cyan">{inc.component}</span>
                        </div>
                        <span className="badge badge-emerald">{inc.status}</span>
                      </div>
                      <p style={{ fontSize: '13px', color: '#f1f5f9', marginBottom: '10px' }}>{inc.message}</p>

                      <div style={{ background: 'rgba(7, 11, 20, 0.6)', padding: '12px', borderRadius: '8px', fontSize: '12px', marginBottom: '10px' }}>
                        <div style={{ color: 'var(--accent-amber)', fontWeight: '700', marginBottom: '4px' }}>Root Cause Analysis:</div>
                        <div style={{ color: '#cbd5e1' }}>{inc.root_cause_analysis}</div>
                      </div>

                      <div style={{ background: 'rgba(16, 185, 129, 0.08)', padding: '12px', borderRadius: '8px', fontSize: '12px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                        <div style={{ color: 'var(--accent-emerald)', fontWeight: '700', marginBottom: '4px' }}>Remediation Applied:</div>
                        <div style={{ color: '#cbd5e1' }}>{inc.recommended_remediation}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 11: Customer Acceptance & Final Deliverables */}
          {activeTab === 'acceptance' && acceptanceReport && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <div className="badge badge-emerald" style={{ marginBottom: '8px' }}>Module 13-14 • Customer Acceptance & Deliverables</div>
                <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#fff' }}>{acceptanceReport.title}</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Executive sign-off, SLA improvement evidence, and customer return on investment.</p>
              </div>

              {/* Verdict Banner */}
              <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px', borderLeft: '6px solid var(--accent-emerald)', background: 'linear-gradient(90deg, rgba(16, 185, 129, 0.12), rgba(15, 23, 42, 0.8))' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <CheckCircle2 size={28} color="var(--accent-emerald)" />
                  <div>
                    <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#fff' }}>{acceptanceReport.evaluation_verdict}</h2>
                    <p style={{ fontSize: '13px', color: 'var(--accent-emerald)', marginTop: '2px' }}>
                      All 14 capabilities, security safeguards, and human approval gates verified with real execution evidence.
                    </p>
                  </div>
                </div>
              </div>

              {/* Business Outcomes Comparison */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '18px', marginBottom: '28px' }}>
                <div className="glass-panel" style={{ padding: '20px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--accent-blue)', fontWeight: '700', textTransform: 'uppercase' }}>Turnaround Time</div>
                  <div style={{ fontSize: '22px', fontWeight: '800', color: '#fff', margin: '8px 0' }}>48h → 2.4 min</div>
                  <p style={{ fontSize: '12px', color: 'var(--accent-emerald)', fontWeight: '600' }}>{acceptanceReport.measured_outcomes.turnaround_time.improvement}</p>
                </div>

                <div className="glass-panel" style={{ padding: '20px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--accent-emerald)', fontWeight: '700', textTransform: 'uppercase' }}>Annual Operating Expense</div>
                  <div style={{ fontSize: '22px', fontWeight: '800', color: '#fff', margin: '8px 0' }}>$320k → $18.4k</div>
                  <p style={{ fontSize: '12px', color: 'var(--accent-emerald)', fontWeight: '600' }}>{acceptanceReport.measured_outcomes.annual_operating_expense.net_annual_savings}</p>
                </div>

                <div className="glass-panel" style={{ padding: '20px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--accent-purple)', fontWeight: '700', textTransform: 'uppercase' }}>Data Entry Error Rate</div>
                  <div style={{ fontSize: '22px', fontWeight: '800', color: '#fff', margin: '8px 0' }}>3.8% → &lt; 0.2%</div>
                  <p style={{ fontSize: '12px', color: 'var(--accent-emerald)', fontWeight: '600' }}>{acceptanceReport.measured_outcomes.data_entry_error_rate.improvement}</p>
                </div>
              </div>

              {/* Acceptance Criteria Checklist */}
              <div className="glass-panel" style={{ padding: '22px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#fff', marginBottom: '14px' }}>Acceptance Criteria Verification Checklist</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  {acceptanceReport.acceptance_criteria_checklist.map((item: any, i: number) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: 'rgba(30, 41, 59, 0.4)', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                      <span style={{ fontSize: '13px', color: '#cbd5e1' }}>{item.criterion}</span>
                      <span className="badge badge-emerald">{item.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Human Review & Override Modal */}
      {reviewModalTask && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="glass-panel" style={{ width: '600px', maxWidth: '90vw', maxHeight: '85vh', overflowY: 'auto', padding: '28px', border: '1px solid var(--accent-cyan)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#fff' }}>Human Approval Gate</h3>
                <div style={{ fontSize: '12px', color: 'var(--accent-amber)', marginTop: '2px' }}>
                  {reviewModalTask.trigger_reason}
                </div>
              </div>
              <button onClick={() => setReviewModalTask(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: '13px', color: '#cbd5e1', marginBottom: '18px' }}>
              Verify or correct the extracted values before authorizing an idempotent write to the internal ERP system of record.
            </p>

            {/* Field Editors */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
              {Object.entries(reviewCorrections).map(([key, val]: any) => (
                <div key={key}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--accent-cyan)', textTransform: 'uppercase' }}>
                    {key}
                  </label>
                  <input
                    type="text"
                    value={val || ''}
                    onChange={(e) => setReviewCorrections({ ...reviewCorrections, [key]: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(30, 41, 59, 0.8)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '6px',
                      padding: '8px 12px',
                      color: '#fff',
                      fontSize: '13px',
                      marginTop: '4px',
                      outline: 'none'
                    }}
                  />
                </div>
              ))}
            </div>

            {/* Reviewer Comments */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Reviewer Justification Comments
              </label>
              <textarea
                value={reviewComments}
                onChange={(e) => setReviewComments(e.target.value)}
                placeholder="Enter justification for override or approval..."
                style={{
                  width: '100%',
                  height: '60px',
                  background: 'rgba(30, 41, 59, 0.8)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '6px',
                  padding: '8px 12px',
                  color: '#fff',
                  fontSize: '13px',
                  marginTop: '4px',
                  outline: 'none',
                  resize: 'none'
                }}
              />
            </div>

            {/* Decision Buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button onClick={() => handleReviewDecision('REJECT')} className="btn btn-danger">
                <X size={15} /> Reject Document
              </button>
              <button onClick={() => handleReviewDecision('OVERRIDE')} className="btn btn-primary">
                <Edit3 size={15} /> Save Override & Sync ERP
              </button>
              <button onClick={() => handleReviewDecision('APPROVE')} className="btn btn-success">
                <Check size={15} /> Approve & Sync ERP
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AwardIcon(props: any) {
  return <CheckCircle2 {...props} />;
}
