export type RoleId =
  | 'customer'
  | 'broker'
  | 'intake_exec'
  | 'doc_processor'
  | 'qc_reviewer'
  | 'underwriter'
  | 'uw_approver'
  | 'team_lead'
  | 'admin'
  | 'management';

export type ScreenId =
  | 'dashboard'
  | 'submissions'
  | 'create_submission'
  | 'upload_centre'
  | 'batch_centre'
  | 'ai_workspace'
  | 'qc_review'
  | 'exceptions'
  | 'underwriting'
  | 'approval_centre'
  | 'workflow_designer'
  | 'ai_assistant'
  | 'achievements'
  | 'analytics'
  | 'admin_audit';

export type LevelName =
  | 'Explorer'
  | 'Contributor'
  | 'Specialist'
  | 'Expert'
  | 'Master';

export type PipelineStage =
  | 'Upload'
  | 'Classification'
  | 'OCR'
  | 'Extraction'
  | 'Validation'
  | 'QC'
  | 'Completion';

export type ProcessingStatus =
  | 'Queued'
  | 'Processing'
  | 'Needs Review'
  | 'Verified'
  | 'Exception'
  | 'Failed';

export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface RoleProfile {
  id: RoleId;
  label: string;
  shortLabel: string;
  personaName: string;
  department: string;
  greeting: string;
  primaryScreens: ScreenId[];
  focusSummary: string;
  gamificationScope: 'friendly_progress' | 'quality_productivity' | 'governance_muted' | 'executive_analytics';
  kpis: {
    label: string;
    value: string;
    delta: string;
    tone: 'blue' | 'purple' | 'mint' | 'cyan' | 'amber';
  }[];
}

export interface BadgeItem {
  id: string;
  name: string;
  description: string;
  category: 'Quality' | 'Intake' | 'AI & Automation' | 'Collaboration' | 'Learning';
  earned: boolean;
  earnedDate?: string;
  progress: number;
  target: number;
  xpBonus: number;
  accent: 'blue' | 'purple' | 'cyan' | 'mint' | 'amber';
}

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  xpReward: number;
  completed: boolean;
  roles: RoleId[] | 'all';
  guardrailNote: string;
}

export interface TeamChallenge {
  id: string;
  title: string;
  metric: string;
  current: number;
  target: number;
  unit: string;
  participants: number;
  daysLeft: number;
  teamName: string;
}

export interface XPHistoryEntry {
  id: string;
  timestamp: string;
  action: string;
  xp: number;
  evidenceRef: string;
  category: 'Accuracy' | 'QC' | 'Exception' | 'SLA' | 'Collaboration' | 'Learning';
}

export interface SubmissionRecord {
  id: string;
  insuredName: string;
  broker: string;
  product: string;
  effectiveDate: string;
  documentCount: number;
  status: 'Intake' | 'AI Processing' | 'QC Review' | 'Underwriting' | 'Approval Pending' | 'Bound';
  assignedTeam: string;
  slaStatus: 'On Track' | 'At Risk' | 'Breached';
  slaHoursRemaining: number;
  priority: 'Standard' | 'High' | 'Urgent';
  premiumEstimate: string;
  completeness: number;
}

export interface BatchDocument {
  id: string;
  fileName: string;
  submissionId: string;
  category: string;
  stage: PipelineStage;
  status: ProcessingStatus;
  confidence: number;
  pages: number;
  durationSec: number;
  exceptionReason?: string;
}

export interface BatchJob {
  id: string;
  name: string;
  submittedBy: string;
  createdAt: string;
  totalFiles: number;
  completedFiles: number;
  processingFiles: number;
  failedFiles: number;
  reviewFiles: number;
  exceptionCount: number;
  speedDocsPerMin: number;
  documents: BatchDocument[];
}

export interface ExtractedField {
  id: string;
  section: 'Insured & Policy' | 'Coverage & Limits' | 'Loss History' | 'Property & Exposure';
  label: string;
  value: string;
  originalValue: string;
  confidence: number;
  status: 'Verified' | 'Needs Review' | 'Corrected' | 'Conflict';
  sourceDocId: string;
  sourceDocName: string;
  pageNumber: number;
  bbox: { x: number; y: number; w: number; h: number };
  aiExplanation: string;
  reasonCode?: string;
}

export interface WorkspaceDocument {
  id: string;
  submissionId: string;
  name: string;
  category: 'ACORD 125' | 'Loss Run' | 'Statement of Values' | 'Financials' | 'Supplemental';
  classificationConfidence: number;
  status: ProcessingStatus;
  pages: number;
  summary: string;
  pageContent: {
    page: number;
    heading: string;
    lines: string[];
  }[];
}

export interface QCQueueItem {
  id: string;
  submissionId: string;
  insuredName: string;
  documentName: string;
  fieldLabel: string;
  originalValue: string;
  aiProposedValue: string;
  confidence: number;
  severity: Severity;
  evidenceSnippet: string;
  pageRef: string;
  status: 'Pending' | 'Accepted' | 'Corrected' | 'Returned';
  reviewerComment?: string;
}

export interface ExceptionItem {
  id: string;
  submissionId: string;
  insuredName: string;
  type:
    | 'Missing Document'
    | 'Low-Confidence Extraction'
    | 'Duplicate File'
    | 'Conflicting Information'
    | 'Invalid Document'
    | 'Cross-Document Discrepancy'
    | 'Validation Rule';
  severity: Severity;
  title: string;
  detail: string;
  evidenceRef: string;
  status: 'Open' | 'In Review' | 'Resolved';
  assignedTo: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  target: string;
  aiTrace: string;
  outcome: 'Verified' | 'Flagged' | 'Approved' | 'Config Updated';
}
