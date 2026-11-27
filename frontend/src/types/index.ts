export type Language = 'ta' | 'en';
export type UserRole = 'farmer' | 'family_member' | 'krishi_sakhi';
export type ReportStatus =
  | 'DRAFT'
  | 'READY_FOR_REPORTING'
  | 'SUBMISSION_ATTEMPTED'
  | 'ACKNOWLEDGED';

export type PhotoCategory = 'wide' | 'closeup' | 'boundary';

export type SyncStatus = 'synced' | 'saved_offline' | 'pending_sync' | 'sync_failed';

export interface User {
  id: string;
  name: string;
  mobile: string;
  role: UserRole;
  language: Language;
  is_demo: boolean;
  created_at?: string;
}

export interface EvidenceItem {
  id: string;
  report_id: string;
  category: PhotoCategory;
  file_path: string;
  file_url: string;
  original_filename?: string;
  mime_type: string;
  file_size: number;
  sha256_hash?: string;
  latitude?: number | null;
  longitude?: number | null;
  captured_at: string;
  created_at?: string;
  local_preview_url?: string;
  pending_upload?: boolean;
}

export interface TimelineEventItem {
  id: string;
  report_id: string;
  event_type: string;
  title: string;
  description: string;
  status: string;
  related_evidence_id?: string | null;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface SubmissionRecordItem {
  id: string;
  report_id: string;
  channel: string;
  attempt_time: string;
  ticket_number?: string | null;
  acknowledgement_status: string;
  notes?: string | null;
  user_confirmed_unverified: boolean;
}

export interface ConversationTurn {
  id: string;
  speaker: 'assistant' | 'farmer';
  text: string;
  timestamp: string;
  extractedKeys?: string[];
}

export interface ConversationState {
  phase: 'greeting' | 'confirming' | 'asking' | 'completed' | 'stopped';
  currentField: string | null;
  pendingConfirmationFields: string[];
  turns: ConversationTurn[];
  fieldHistory: string[];
  lastPrompt: string;
}

export interface CropLossReport {
  id: string;
  user_id: string;
  farmer_name?: string | null;
  mobile?: string | null;
  crop?: string | null;
  damage_type?: string | null;
  acres?: number | null;
  incident_date?: string | null;
  incident_time?: string | null;
  village?: string | null;
  district?: string | null;
  survey_number?: string | null;
  policy_number?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  location_source?: string | null;
  status: ReportStatus;
  completeness_score: number;
  completeness_total: number;
  is_demo: boolean;
  report_summary?: string | null;
  conversation_state?: ConversationState | null;
  generated_at?: string | null;
  created_at?: string;
  updated_at?: string;
  evidence_count?: number;
  evidence_categories?: PhotoCategory[];
  evidence?: EvidenceItem[];
  timeline_events?: TimelineEventItem[];
  submissions?: SubmissionRecordItem[];
  // Local offline-first metadata
  sync_status?: SyncStatus;
  local_updated_at?: string;
}

export interface CompletenessCheckItem {
  key: string;
  tier: 'mandatory' | 'scheme_dependent' | 'recommended';
  label_en: string;
  label_ta: string;
  completed: boolean;
  value_summary?: string | null;
  missing_categories?: PhotoCategory[];
  action_route: string;
  action_label_en: string;
  action_label_ta: string;
}

export interface CompletenessResult {
  report_id: string;
  score: number;
  total: number;
  percentage: number;
  ready_for_reporting: boolean;
  headline_en: string;
  headline_ta: string;
  checks: CompletenessCheckItem[];
  completed_items: CompletenessCheckItem[];
  missing_items: CompletenessCheckItem[];
  recommended_additions: CompletenessCheckItem[];
  validation_errors: Array<{
    field: string;
    message_en: string;
    message_ta: string;
  }>;
}

export interface DashboardStats {
  total_reports: number;
  draft_reports: number;
  ready_reports: number;
  submission_attempted_reports: number;
  acknowledged_reports: number;
  average_completeness_pct: number;
}

export interface AccessibilitySettings {
  largeText: boolean;
  highContrast: boolean;
  voiceOutput: boolean;
  speechRate: number;
}
