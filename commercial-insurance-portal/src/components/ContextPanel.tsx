import React, { useState } from 'react';
import {
  Bot,
  FileText,
  HelpCircle,
  Lock,
  MessageSquare,
  Send,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  AuditEvent,
  CommunicationMessage,
  NavId,
  Submission,
  UserRole,
} from '../types/portal';

interface ContextPanelProps {
  role: UserRole;
  activeSubmission: Submission;
  messages: CommunicationMessage[];
  auditEvents: AuditEvent[];
  onJumpToEvidence: (docId: string, fieldId: string) => void;
  onNavigate: (nav: NavId) => void;
  onAddMessage: (msg: Omit<CommunicationMessage, 'id' | 'timestamp'>) => void;
  onClose?: () => void;
}

export function ContextPanel({
  role,
  activeSubmission,
  messages,
  auditEvents,
  onJumpToEvidence,
  onNavigate,
  onAddMessage,
  onClose,
}: ContextPanelProps) {
  const [tab, setTab] = useState<'ai' | 'summary' | 'activity' | 'comments' | 'help'>('ai');
  const [prompt, setPrompt] = useState('');
  const [aiHistory, setAiHistory] = useState<
    { role: 'user' | 'assistant'; text: string; citation?: { label: string; docId: string; fieldId: string } }[]
  >([
    {
      role: 'assistant',
      text: `Active context: ${activeSubmission.id} (${activeSubmission.insuredName}). Detected 1 missing document (5-Yr Loss Runs) and a $1.6M revenue variance between ACORD 125 and FY25 Audited Financials.`,
      citation: { label: 'Inspect Revenue Conflict (DOC-9001 p.2)', docId: 'DOC-9001', fieldId: 'f-revenue' },
    },
  ]);
  const [commentBody, setCommentBody] = useState('');
  const isExternalRole = role === 'Customer' || role === 'Broker';
  const [commentVisibility, setCommentVisibility] = useState<'Customer-Visible' | 'Internal-Only'>(
    isExternalRole ? 'Customer-Visible' : 'Internal-Only'
  );

  const visibleMessages = messages.filter(
    (m) =>
      m.submissionId === activeSubmission.id &&
      (!isExternalRole || m.visibility === 'Customer-Visible')
  );

  const handleAskAI = (queryText?: string) => {
    const q = (queryText ?? prompt).trim();
    if (!q) return;
    const lower = q.toLowerCase();
    let reply = `Summary for ${activeSubmission.id}: ${activeSubmission.businessLine}, Limit $${(
      activeSubmission.requestedLimit / 1_000_000
    ).toFixed(1)}M, Status: ${activeSubmission.status}.`;
    let citation: { label: string; docId: string; fieldId: string } | undefined = {
      label: 'View ACORD 125 Limits (DOC-9001 p.3)',
      docId: 'DOC-9001',
      fieldId: 'f-limits',
    };

    if (lower.includes('missing')) {
      reply =
        'Missing mandatory item: 5-Year Valued Carrier Loss Runs. Page 3 Prior Claims section has an illegible handwritten note (52% confidence).';
      citation = { label: 'Jump to Prior Claims Exception (p.3)', docId: 'DOC-9001', fieldId: 'f-claims' };
    } else if (lower.includes('revenue') || lower.includes('discrepanc') || lower.includes('compare')) {
      reply =
        'Cross-document discrepancy: ACORD 125 lists Gross Annual Revenue as $12,500,000 (96% conf), whereas FY25 Audited Financials report $14,100,000 (97% conf). Variance: +12.8%.';
      citation = { label: 'Highlight Revenue Evidence (p.2)', docId: 'DOC-9001', fieldId: 'f-revenue' };
    } else if (lower.includes('flag') || lower.includes('why')) {
      reply =
        'Flagged by ExtractionAgent-v4.2 & CrossDocValidator-v2.1 due to (1) Prior Claims confidence 52% < 75% critical threshold and (2) $1.6M revenue mismatch.';
      citation = { label: 'Inspect Flagged Field (DOC-9001 p.3)', docId: 'DOC-9001', fieldId: 'f-claims' };
    }

    setAiHistory((prev) => [
      ...prev,
      { role: 'user', text: q },
      { role: 'assistant', text: reply, citation },
    ]);
    setPrompt('');
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    onAddMessage({
      submissionId: activeSubmission.id,
      visibility: isExternalRole ? 'Customer-Visible' : commentVisibility,
      author: `Current User (${role})`,
      authorRole: role,
      subject: 'Submission Note',
      body: commentBody.trim(),
      status: 'Logged',
    });
    setCommentBody('');
  };

  return (
    <aside className="context-panel" aria-label="Contextual Assistant and Case Panel">
      <div className="context-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Sparkles size={16} color="var(--color-primary)" />
          <strong style={{ fontFamily: 'var(--font-heading)', fontSize: 14 }}>Contextual Copilot</strong>
        </div>
        {onClose ? (
          <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={onClose} aria-label="Close panel">
            <X size={14} />
          </button>
        ) : null}
      </div>

      <div className="tabs" style={{ padding: '0 8px' }}>
        {(
          [
            ['ai', 'AI Assistant'],
            ['summary', 'Case'],
            ['activity', 'Activity'],
            ['comments', 'Notes'],
            ['help', 'Help'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            className={`tab-btn ${tab === id ? 'active' : ''}`}
            style={{ padding: '9px 9px', fontSize: 12 }}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="context-panel-body">
        {tab === 'ai' && (
          <>
            <div className="banner banner-info" style={{ padding: 10, fontSize: 12 }}>
              <Bot size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Explainable RAG Guardrail:</strong> AI cites source pages and never overrides human underwriting or approval decisions.
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[
                'Which documents are missing?',
                'Show revenue discrepancies',
                'Why was this flagged?',
              ].map((q) => (
                <button
                  key={q}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: 11.5 }}
                  onClick={() => handleAskAI(q)}
                >
                  {q}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {aiHistory.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: 10,
                    borderRadius: 'var(--radius-md)',
                    background:
                      item.role === 'user' ? 'var(--color-primary-subtle)' : 'var(--color-secondary-surface)',
                    fontSize: 12.5,
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 11, marginBottom: 4, color: 'var(--color-secondary-text)' }}>
                    {item.role === 'user' ? `YOU (${role.toUpperCase()})` : 'AEGIS AI ASSISTANT'}
                  </div>
                  <div>{item.text}</div>
                  {item.citation ? (
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ marginTop: 8, width: '100%', justifyContent: 'flex-start', fontSize: 11.5 }}
                      onClick={() => onJumpToEvidence(item.citation!.docId, item.citation!.fieldId)}
                    >
                      <FileText size={13} color="var(--color-primary)" />
                      <span>{item.citation.label}</span>
                    </button>
                  ) : null}
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskAI();
              }}
              style={{ marginTop: 'auto', display: 'flex', gap: 6 }}
            >
              <input
                className="input input-sm"
                placeholder="Ask with evidence citations..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                aria-label="Ask AI Assistant"
              />
              <button className="btn btn-primary btn-sm" type="submit" aria-label="Send query">
                <Send size={13} />
              </button>
            </form>
          </>
        )}

        {tab === 'summary' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
            <div className="card card-compact">
              <div style={{ fontSize: 11, color: 'var(--color-secondary-text)', fontWeight: 700 }}>ACTIVE SUBMISSION</div>
              <div style={{ fontWeight: 700, fontSize: 15, marginTop: 2 }}>{activeSubmission.id}</div>
              <div style={{ color: 'var(--color-secondary-text)' }}>{activeSubmission.insuredName}</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div className="card card-compact">
                <div style={{ fontSize: 11, color: 'var(--color-secondary-text)' }}>Line</div>
                <div style={{ fontWeight: 600 }}>{activeSubmission.businessLine}</div>
              </div>
              <div className="card card-compact">
                <div style={{ fontSize: 11, color: 'var(--color-secondary-text)' }}>Requested Limit</div>
                <div className="tabular-nums" style={{ fontWeight: 600 }}>
                  ${(activeSubmission.requestedLimit / 1_000_000).toFixed(1)}M
                </div>
              </div>
              <div className="card card-compact">
                <div style={{ fontSize: 11, color: 'var(--color-secondary-text)' }}>SLA Remaining</div>
                <div className="tabular-nums" style={{ fontWeight: 600 }}>{activeSubmission.slaDue}</div>
              </div>
              <div className="card card-compact">
                <div style={{ fontSize: 11, color: 'var(--color-secondary-text)' }}>AI Confidence</div>
                <div className="tabular-nums" style={{ fontWeight: 600 }}>{activeSubmission.aiConfidenceAvg}%</div>
              </div>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('doc-processing')}>
              Open Document Workspace
            </button>
          </div>
        )}

        {tab === 'activity' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {auditEvents.slice(0, 6).map((ev) => (
              <div key={ev.id} className="card card-compact" style={{ fontSize: 12.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <strong>{ev.event}</strong>
                  <span className="font-mono" style={{ fontSize: 11, color: 'var(--color-secondary-text)' }}>
                    {ev.timestamp.slice(11, 16)}
                  </span>
                </div>
                <div style={{ color: 'var(--color-secondary-text)', fontSize: 12 }}>{ev.entity}</div>
                <div style={{ marginTop: 4, fontSize: 11.5 }}>
                  By <span style={{ fontWeight: 600 }}>{ev.actor}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'comments' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
              {visibleMessages.map((m) => (
                <div
                  key={m.id}
                  className="card card-compact"
                  style={{
                    borderLeft: `3px solid ${
                      m.visibility === 'Internal-Only' ? 'var(--color-warning)' : 'var(--color-info)'
                    }`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span className={`chip ${m.visibility === 'Internal-Only' ? 'chip-warning' : 'chip-info'}`}>
                      {m.visibility === 'Internal-Only' ? <Lock size={11} /> : <MessageSquare size={11} />}
                      <span>{m.visibility}</span>
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--color-secondary-text)' }}>{m.timestamp.slice(0, 10)}</span>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 12.5 }}>{m.author}</div>
                  <div style={{ fontSize: 12.5, marginTop: 3 }}>{m.body}</div>
                </div>
              ))}
            </div>
            <form onSubmit={handlePostComment} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {!isExternalRole && (
                <select
                  className="select select-sm"
                  value={commentVisibility}
                  onChange={(e) => setCommentVisibility(e.target.value as 'Customer-Visible' | 'Internal-Only')}
                  aria-label="Comment visibility"
                >
                  <option value="Internal-Only">Internal-Only (Hidden from Customer/Broker)</option>
                  <option value="Customer-Visible">Customer-Visible</option>
                </select>
              )}
              <textarea
                className="textarea"
                rows={2}
                placeholder="Add case comment..."
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
              />
              <button className="btn btn-primary btn-sm" type="submit">
                Post Note
              </button>
            </form>
          </div>
        )}

        {tab === 'help' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
            <div className="card card-compact">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 6 }}>
                <HelpCircle size={15} color="var(--color-primary)" />
                <span>Document Workspace Shortcuts</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 5 }}>
                <li><code>J</code> / <code>K</code> — Next / Previous field</li>
                <li><code>A</code> — Accept selected extraction</li>
                <li><code>E</code> — Edit selected field</li>
                <li><code>F</code> — Flag field exception</li>
                <li><code>[</code> / <code>]</code> — Previous / Next page</li>
                <li><code>Ctrl + K</code> — Global search</li>
              </ul>
            </div>
            <div className="card card-compact">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 4 }}>
                <UserCheck size={15} color="var(--color-success)" />
                <span>RBAC & Segregation Policy</span>
              </div>
              <p style={{ margin: 0, color: 'var(--color-secondary-text)' }}>
                Switch roles in the top-right profile selector to verify permission-aware navigation, field masking, and internal-note isolation.
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
