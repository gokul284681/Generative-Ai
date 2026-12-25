import {
  Document,
  NormalizedClaim,
  ValidationFlag,
  LossRunAnalytics,
  RenewalSummary,
  AuditEvent,
  UserPersona,
  LLMUsageSummary,
  LLMUsageRecord,
  AgentUsage,
  ModelUsage,
  ModelPricing,
} from './types';

const API_BASE = '/v1';

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

function getHeaders(contentType: string | null = 'application/json'): HeadersInit {
  const headers: Record<string, string> = {};
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  return headers;
}

export async function login(email: string, password: string = 'demo1234'): Promise<{ access_token: string; user: UserPersona }> {
  const formData = new URLSearchParams();
  formData.append('username', email);
  formData.append('password', password);

  const res = await fetch(`${API_BASE}/auth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData.toString(),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Login failed' }));
    throw new Error(err.detail || 'Authentication failed');
  }

  const data = await res.json();
  setAuthToken(data.access_token);
  return {
    access_token: data.access_token,
    user: {
      id: 'u-current',
      name: data.user_name,
      email: email,
      role: data.role_id,
      tenant_id: data.tenant_id,
      token: data.access_token,
    },
  };
}

export async function getSystemHealth(): Promise<any> {
  const res = await fetch(`${API_BASE}/health`);
  return res.json();
}

export async function listDocuments(): Promise<Document[]> {
  const res = await fetch(`${API_BASE}/documents`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch documents');
  return res.json();
}

export async function uploadDocument(file: File, layoutId?: string): Promise<Document> {
  const formData = new FormData();
  formData.append('file', file);
  if (layoutId) {
    formData.append('layout_id', layoutId);
  }

  const res = await fetch(`${API_BASE}/documents/upload`, {
    method: 'POST',
    headers: getHeaders(null), // Let browser set boundary
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Upload failed' }));
    throw new Error(err.detail || 'Upload failed');
  }
  return res.json();
}

export async function processDocument(documentId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/documents/${documentId}/process`, {
    method: 'POST',
    headers: getHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Processing failed' }));
    throw new Error(err.detail || 'Processing failed');
  }
  return res.json();
}

export async function getDocumentClaims(documentId: string): Promise<NormalizedClaim[]> {
  const res = await fetch(`${API_BASE}/documents/${documentId}/claims`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch claims');
  return res.json();
}

export async function getDocumentFlags(documentId: string): Promise<ValidationFlag[]> {
  const res = await fetch(`${API_BASE}/documents/${documentId}/flags`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch validation flags');
  return res.json();
}

export async function getDocumentAnalytics(documentId: string): Promise<{ analytics: LossRunAnalytics; facts: any[] }> {
  const res = await fetch(`${API_BASE}/documents/${documentId}/analytics`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch analytics');
  return res.json();
}

export async function getDocumentSummary(documentId: string): Promise<RenewalSummary> {
  const res = await fetch(`${API_BASE}/documents/${documentId}/summary`, {
    method: 'POST',
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error('Failed to generate renewal summary');
  return res.json();
}

export async function applyReviewAction(params: {
  flagId: string;
  action: 'APPROVE' | 'EDIT' | 'REJECT';
  correctedValue?: any;
  reason: string;
  version: number;
}): Promise<any> {
  const res = await fetch(`${API_BASE}/review/action`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      flag_id: params.flagId,
      action: params.action,
      corrected_value: params.correctedValue,
      reason: params.reason,
      version: params.version,
    }),
  });

  if (res.status === 409) {
    const err = await res.json();
    throw new Error(`OptimisticLockError (HTTP 409): ${err.detail || 'Stale version detected. Another reviewer modified this flag.'}`);
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Action failed' }));
    throw new Error(err.detail || 'Review action failed');
  }
  return res.json();
}

export async function finalizeDocument(documentId: string): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/documents/${documentId}/finalize`, {
    method: 'POST',
    headers: getHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Finalization failed' }));
    throw new Error(err.detail || 'Finalization blocked by unresolved validation flags.');
  }
  return res.json();
}

export function getExportUrl(documentId: string, format: 'csv' | 'xlsx' | 'pdf'): string {
  return `${API_BASE}/documents/${documentId}/export/${format}`;
}

// Carrier Knowledge & RAG APIs
export async function listCarrierGuides(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/carriers/guides`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch carrier appetite guides');
  return res.json();
}

export async function queryCarrierAppetite(query: string, carrierName?: string): Promise<any> {
  const res = await fetch(`${API_BASE}/carriers/query`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      query,
      carrier_name: carrierName || undefined,
      top_k: 3,
    }),
  });
  if (!res.ok) throw new Error('Failed to query carrier appetite guides');
  return res.json();
}

// Placement Recommendation APIs
export async function listSubmissions(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/placement/submissions`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch client submissions');
  return res.json();
}

export async function getSubmission(submissionId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/placement/submissions/${submissionId}`, { headers: getHeaders() });
  if (!res.ok) throw new Error(`Failed to fetch submission ${submissionId}`);
  return res.json();
}

export async function generatePlacementRecommendations(submissionId: string): Promise<any[]> {
  const res = await fetch(`${API_BASE}/placement/submissions/${submissionId}/recommendations`, {
    method: 'POST',
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error('Failed to generate placement recommendations');
  return res.json();
}

export async function approveSubmission(submissionId: string, reviewerId: string, notes: string = ''): Promise<any> {
  const res = await fetch(`${API_BASE}/placement/submissions/${submissionId}/approve`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      reviewer_id: reviewerId,
      notes,
    }),
  });
  if (!res.ok) throw new Error('Failed to approve placement proposal');
  return res.json();
}

// Evaluation APIs
export async function getEvaluationMetrics(): Promise<any> {
  const res = await fetch(`${API_BASE}/evaluations/metrics`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch evaluation metrics');
  return res.json();
}

export async function runLiveEvaluation(): Promise<any> {
  const res = await fetch(`${API_BASE}/evaluations/run`, {
    method: 'POST',
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error('Failed to trigger live benchmark evaluation');
  return res.json();
}

// Operational & Health APIs
export async function getDatabaseHealth(): Promise<any> {
  const res = await fetch(`${API_BASE}/health/db`);
  if (!res.ok) throw new Error('Failed to fetch database health');
  return res.json();
}

export async function getLLMHealth(): Promise<any> {
  const res = await fetch(`${API_BASE}/health/llm`);
  if (!res.ok) throw new Error('Failed to fetch LLM health');
  return res.json();
}

// Audit & Lineage APIs
export async function getAuditEvents(limit: number = 50, entity?: string): Promise<AuditEvent[]> {
  const params = new URLSearchParams();
  params.append('limit', limit.toString());
  if (entity) params.append('entity', entity);
  const res = await fetch(`${API_BASE}/audit/events?${params.toString()}`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch audit events');
  return res.json();
}

export async function verifyAuditLineage(): Promise<{
  tenant_id: string;
  is_valid: boolean;
  total_events_checked: number;
  latest_hash: string | null;
  timestamp: string;
  verification_algorithm: string;
}> {
  const res = await fetch(`${API_BASE}/audit/verify`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to verify audit hash chain');
  return res.json();
}

// LLM Observability & Token Metrics APIs
export async function getLLMUsageSummary(timeRangeHours?: number, agentName?: string): Promise<LLMUsageSummary> {
  const params = new URLSearchParams();
  if (timeRangeHours) params.append('time_range_hours', timeRangeHours.toString());
  if (agentName) params.append('agent_name', agentName);
  const res = await fetch(`${API_BASE}/llm/usage/summary?${params.toString()}`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch LLM usage summary');
  return res.json();
}

export async function getLLMUsageRequests(
  limit: number = 50,
  offset: number = 0,
  agentName?: string,
  providerName?: string,
  modelName?: string,
  outcome?: string
): Promise<LLMUsageRecord[]> {
  const params = new URLSearchParams();
  params.append('limit', limit.toString());
  params.append('offset', offset.toString());
  if (agentName) params.append('agent_name', agentName);
  if (providerName) params.append('provider_name', providerName);
  if (modelName) params.append('model_name', modelName);
  if (outcome) params.append('outcome', outcome);

  const res = await fetch(`${API_BASE}/llm/usage/requests?${params.toString()}`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch LLM request telemetry');
  return res.json();
}

export async function getLLMUsageAgents(): Promise<AgentUsage[]> {
  const res = await fetch(`${API_BASE}/llm/usage/agents`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch agent usage metrics');
  return res.json();
}

export async function getLLMUsageModels(): Promise<ModelUsage[]> {
  const res = await fetch(`${API_BASE}/llm/usage/models`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch model usage metrics');
  return res.json();
}

export async function getLLMModelPricing(): Promise<ModelPricing[]> {
  const res = await fetch(`${API_BASE}/llm/usage/pricing`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch model rate cards');
  return res.json();
}

export async function seedLLMBaselineUsage(): Promise<any> {
  const res = await fetch(`${API_BASE}/llm/usage/seed-baseline`, {
    method: 'POST',
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error('Failed to seed baseline token usage');
  return res.json();
}

