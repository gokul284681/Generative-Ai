export interface Document {
  id: string;
  filename: string;
  file_type: string;
  layout_id?: string;
  page_count: number;
  status: 'UPLOADED' | 'PROCESSING' | 'FLAGGED' | 'PROCESSED' | 'FINALIZED' | 'FAILED';
  created_at?: string;
}

export interface BoundingBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface NormalizedClaim {
  id: string;
  claim_number: string;
  date_of_loss: string;
  cause: string;
  status: 'Open' | 'Closed' | 'Pending';
  paid: number;
  reserved: number;
  total_incurred: number;
  line_of_business: string;
  policy_year: number;
  source_page: number;
  source_region?: BoundingBox | null;
  extraction_method: string;
  confidence: number;
  validation_status: 'VALID' | 'FLAGGED' | 'RESOLVED';
  version: number;
}

export interface ValidationFlag {
  flag_id: string;
  claim_number: string;
  rule_code: string;
  severity: 'BLOCKING' | 'WARNING' | 'INFO';
  field: string;
  observed_value: string;
  expected_condition: string;
  explanation: string;
  resolution_status: 'PENDING' | 'APPROVED' | 'EDITED' | 'REJECTED';
  resolved_by?: string | null;
  resolved_at?: string | null;
  version: number;
}

export interface ComputedFact {
  computed_fact_id: string;
  metric_name: string;
  numeric_value: number;
  unit: string;
  currency: string;
  calculation_formula: string;
}

export interface LossRunAnalytics {
  document_id: string;
  total_claims: number;
  open_claims: number;
  closed_claims: number;
  total_paid: number;
  total_reserved: number;
  total_incurred: number;
  average_severity: number;
  large_loss_count: number;
  large_loss_total: number;
  loss_ratio?: number | null;
  year_over_year: Record<string, {
    policy_year: number;
    claim_count: number;
    paid: number;
    reserved: number;
    incurred: number;
    average_severity: number;
  }>;
}

export interface RenewalSummary {
  summary_id: string;
  document_id: string;
  executive_summary: string;
  key_talking_points: string[];
  large_loss_narrative: string;
  cited_fact_ids: string[];
  verification_status: 'PASSED' | 'FLAGGED_FOR_REVIEW' | 'REJECTED';
  unsupported_numbers: string[];
  generation_timestamp: string;
}

export interface AuditEvent {
  id: string;
  tenant_id: string;
  user_id: string;
  entity_name: string;
  action: string;
  payload?: any;
  previous_hash?: string | null;
  hash?: string;
  created_at: string;
}

export interface UserPersona {
  id: string;
  name: string;
  email: string;
  role: string;
  tenant_id: string;
  token?: string;
}

export interface CarrierGuide {
  id: string;
  carrier_name: string;
  title: string;
  effective_date: string;
  lines: string[];
  target_industries: string[];
  hard_exclusions: string[];
  financial_limits: Record<string, string>;
  submission_requirements: string[];
  is_active: boolean;
}

export interface CarrierCitation {
  carrier_name: string;
  guide_title: string;
  section_name: string;
  page_number: number;
  snippet: string;
  relevance_score: number;
}


export interface CarrierRecommendation {
  id?: string;
  carrier_name: string;
  status: 'ELIGIBLE' | 'INELIGIBLE' | 'INSUFFICIENT_INFO';
  rank: number;
  match_score: number;
  reasons: string[];
  hard_exclusions: string[];
  missing_information: string[];
  citations: Array<{
    carrier: string;
    guide_title: string;
    section: string;
    page: number;
  }>;
}

export interface Submission {
  id: string;
  tenant_id: string;
  client_name: string;
  exposures: Record<string, any>;
  status: 'DRAFT' | 'APPROVED' | 'EXPORTED';
  approved_by?: string | null;
  approved_at?: string | null;
  recommendations: CarrierRecommendation[];
}

export interface MetricItem {
  name: string;
  category: 'extraction' | 'rag' | 'placement' | 'system';
  status: 'MEASURED' | 'NOT_RUN' | 'UNAVAILABLE' | 'NA';
  value?: number | null;
  formatted_value: string;
  target_threshold: string;
  passed?: boolean | null;
  numerator?: number | null;
  denominator?: number | null;
  unit: string;
  reason?: string | null;
}

export interface RAGTokenMetrics {
  query_tokens: number;
  context_tokens: number;
  output_tokens: number;
  total_tokens: number;
  retrieved_chunks_count: number;
  unique_sources_count: number;
  token_counting_method: string;
  measurement_status: string;
}

export interface CarrierQueryResponse {
  query: string;
  answer: string;
  citations: CarrierCitation[];
  should_abstain: boolean;
  abstention_reason?: string | null;
  confidence_score: number;
  model: string;
  latency_ms: number;
  rag_token_metrics?: RAGTokenMetrics | null;
}

export interface TokenEfficiencySummary {
  evaluation_dataset: string;
  dataset_version: string;
  cases_evaluated: number;
  model_calls_count: number;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  avg_tokens_per_case: number;
  median_tokens_per_case: number;
  p95_tokens_per_case: number;
  retry_tokens_consumed: number;
  avg_latency_ms: number;
  estimated_cost_usd: number;
  cost_status: string;
  measurement_status: string;
  token_counting_method: string;
}

export interface EvaluationSuite {
  evaluation_id: string;
  dataset_version: string;
  run_timestamp: string;
  total_metrics_count: number;
  measured_count: number;
  unmeasured_count: number;
  metrics: MetricItem[];
  notes: string;
  token_efficiency?: TokenEfficiencySummary | null;
}

export interface LLMUsageSummary {
  tenant_id: string;
  total_prompt_tokens: number;
  total_completion_tokens: number;
  total_tokens: number;
  total_cached_tokens: number;
  total_reasoning_tokens: number;
  total_calls: number;
  total_workflows: number;
  average_tokens_per_call: number;
  total_estimated_cost_usd: number;
  fallback_count: number;
  fallback_rate: number;
  error_count: number;
  error_rate: number;
  average_latency_ms: number;
  output_throughput_tps: number;
  measurement_status_breakdown: Record<string, number>;
  pricing_notice: string;
}

export interface LLMUsageRecord {
  id: string;
  request_id: string;
  trace_id?: string | null;
  tenant_id: string;
  submission_id?: string | null;
  document_id?: string | null;
  agent_name: string;
  task_type: string;
  provider_name: string;
  model_name: string;
  provider_request_id?: string | null;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  cached_input_tokens: number;
  reasoning_tokens: number;
  token_counting_method: string;
  measurement_status: 'provider_reported' | 'locally_counted' | 'estimated' | 'unavailable' | string;
  request_latency_ms: number;
  ttft_ms?: number | null;
  retry_attempt: number;
  fallback_status: string;
  request_outcome: 'SUCCESS' | 'FAILED' | 'ABSTAINED' | string;
  estimated_cost_usd: number;
  cost_calculation_method: string;
  created_at: string;
}

export interface AgentUsage {
  agent_name: string;
  calls_count: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  avg_latency_ms: number;
  total_cost: number;
}

export interface ModelUsage {
  provider_name: string;
  model_name: string;
  calls_count: number;
  total_tokens: number;
  avg_latency_ms: number;
}

export interface ModelPricing {
  id: string;
  provider_name: string;
  model_name: string;
  input_price_per_1k: number;
  output_price_per_1k: number;
  currency: string;
  pricing_source: string;
  effective_version: string;
  calculation_method: string;
  is_active: boolean;
}


