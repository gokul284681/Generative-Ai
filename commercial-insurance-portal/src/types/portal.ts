export type UserRole =
  | 'Customer'
  | 'Broker'
  | 'Intake Operations'
  | 'Document Processor'
  | 'QC Reviewer'
  | 'Underwriter'
  | 'Underwriting Approver'
  | 'Team Lead'
  | 'Administrator'
  | 'Management';

export type NavId =
  | 'home'
  | 'submissions'
  | 'create-submission'
  | 'upload'
  | 'doc-processing'
  | 'batch'
  | 'work-queue'
  | 'qc'
  | 'underwriting'
  | 'approval'
  | 'workflow-designer'
  | 'ai-exceptions'
  | 'analytics'
  | 'repository'
  | 'communication'
  | 'audit'
  | 'admin';

export type SubmissionStatus =
  | 'Draft'
  | 'Submitted'
  | 'Intake Review'
  | 'AI Processing'
  | 'QC Review'
  | 'Underwriting Review'
  | 'Pending Information'
  | 'Approved'
  | 'Declined'
  | 'Referred'
  | 'Closed';

export type PriorityLevel = 'Urgent' | 'High' | 'Normal' | 'Low';
export type SLAStatus = 'On Track' | 'At Risk' | 'Breached';

export interface Submission {
  id: string;
  insuredName: string;
  tradingName: string;
  regNo: string;
  brokerOrg: string;
  brokerContact: string;
  businessLine: 'Commercial Property' | 'General Liability' | 'Cyber Liability' | 'Workers Comp' | 'Commercial Auto';
  policyType: string;
  effectiveDate: string;
  receivedDate: string;
  documentCount: number;
  status: SubmissionStatus;
  assignedUnderwriter: string;
  assignedProcessor: string;
  priority: PriorityLevel;
  slaStatus: SLAStatus;
  slaDue: string;
  requestedLimit: number;
  annualRevenue: number;
  missingDocsCount: number;
  exceptionsCount: number;
  aiConfidenceAvg: number;
}

export interface ExtractedField {
  id: string;
  fieldName: string;
  value: string;
  aiOriginalValue: string;
  confidence: number;
  critical: boolean;
  sourcePage: number;
  snippet: string;
  bbox: { x: number; y: number; w: number; h: number }; // % coordinates on page
  validationStatus: 'Valid' | 'Warning' | 'Conflict' | 'Missing';
  reviewStatus: 'Pending' | 'Accepted' | 'Corrected' | 'Exception' | 'N/A';
  reviewer?: string;
  reviewedAt?: string;
  editReason?: string;
}

export interface DocumentItem {
  id: string;
  submissionId: string;
  filename: string;
  docType: string;
  alternativeTypes: { label: string; confidence: number }[];
  classificationConfidence: number;
  pageCount: number;
  processingStatus: 'Completed' | 'Needs Review' | 'QC Pending' | 'Exception' | 'Processing';
  retentionCategory: string;
  legalHold: boolean;
  version: string;
  uploadedBy: string;
  uploadedAt: string;
  source: 'Portal Upload' | 'Broker Batch' | 'Email Ingestion' | 'API';
  ocrTextLines: { page: number; text: string; highlightId?: string }[];
  fields: ExtractedField[];
}

export interface BatchJob {
  id: string;
  name: string;
  source: string;
  businessLine: string;
  totalFiles: number;
  processed: number;
  failed: number;
  exceptions: number;
  ingestionPct: number;
  aiPct: number;
  qcPct: number;
  createdBy: string;
  startedAt: string;
  status: 'Running' | 'Completed with Exceptions' | 'Completed' | 'Paused';
  files: {
    id: string;
    filename: string;
    submissionId: string;
    docType: string;
    ingestion: 'Validated' | 'Failed' | 'Duplicate';
    aiStatus: 'Extracted' | 'Low Confidence' | 'Pending' | 'Blocked';
    qcStatus: 'Passed' | 'Pending QC' | 'Returned' | 'N/A';
    errorDetail?: string;
  }[];
}

export interface AIExceptionItem {
  id: string;
  submissionId: string;
  documentId: string;
  filename: string;
  category:
    | 'Unreadable document'
    | 'Unsupported format'
    | 'Unknown document type'
    | 'Missing mandatory fields'
    | 'Conflicting information'
    | 'Duplicate document'
    | 'Low-confidence extraction'
    | 'Validation failure'
    | 'Workflow failure';
  severity: 'Critical' | 'High' | 'Medium';
  agentName: string;
  actionPerformed: string;
  detail: string;
  confidence: number;
  humanApprovalRequired: boolean;
  status: 'Open' | 'In Review' | 'Resolved' | 'Escalated';
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  event: string;
  entity: string;
  previousValue: string;
  newValue: string;
  reason: string;
  source: 'Web UI' | 'AI Agent' | 'Batch Engine' | 'Admin Console';
  correlationId: string;
}

export interface CommunicationMessage {
  id: string;
  submissionId: string;
  visibility: 'Customer-Visible' | 'Internal-Only';
  author: string;
  authorRole: string;
  timestamp: string;
  subject: string;
  body: string;
  requestedDocs?: string[];
  status?: 'Awaiting Response' | 'Responded' | 'Logged';
}
