export type LeadStatus = "pending" | "confirmed" | "dismissed" | "deferred";
export type ReviewDecisionType = "confirm" | "dismiss" | "defer";

export interface CaseSummary {
  id: number;
  case_code: string;
  title: string;
  summary: string;
  status: string;
  analysis_mode: string;
  disclaimer: string;
  created_at: string;
}

export interface DemoEnvironment {
  id: number;
  case_id: number;
  env_code: string;
  name: string;
  env_type: string;
  status: string;
  is_local_demo: boolean;
  description: string;
  last_event_at: string;
}

export interface SampleEvent {
  id: number;
  case_id: number;
  environment_id: number;
  event_code: string;
  timestamp: string;
  event_type: string;
  severity: "high" | "medium" | "low";
  source_indicator: string;
  target_indicator: string;
  summary: string;
  raw_payload_json: string;
  is_fictional: boolean;
}

export interface EvidenceRecord {
  id: number;
  case_id: number;
  record_code: string;
  title: string;
  category: string;
  source_type: string;
  observed_at: string;
  observation_detail: string;
  integrity_hash: string;
  is_fictional: boolean;
  is_verified: boolean;
}

export interface SupportingEvidence {
  evidence: EvidenceRecord;
  relevance_note: string;
}

export interface ReviewDecision {
  id: number;
  lead_id: number;
  case_id: number;
  decision: ReviewDecisionType;
  reviewer_name: string;
  rationale: string;
  decided_at: string;
}

export interface Lead {
  id: number;
  case_id: number;
  lead_code: string;
  title: string;
  direct_observation: string;
  hypothesis: string;
  suggested_connection: string;
  source_node_id: string;
  source_node_label: string;
  source_node_type: string;
  target_node_id: string;
  target_node_label: string;
  target_node_type: string;
  edge_label: string;
  confidence_label: string;
  status: LeadStatus;
  is_fictional: boolean;
  is_verified: boolean;
  disclaimer: string;
  supporting_evidence: SupportingEvidence[];
  review_decisions: ReviewDecision[];
}

export interface LeadCounts {
  total: number;
  pending: number;
  confirmed: number;
  dismissed: number;
  deferred: number;
}

export interface DashboardData {
  case: CaseSummary;
  analysis_mode: string;
  simulation_notice: string;
  lead_counts: LeadCounts;
  environment_count: number;
  event_count: number;
  evidence_count: number;
  recent_events: SampleEvent[];
  recent_decisions: ReviewDecision[];
}

export interface GraphNodeData {
  id: string;
  label: string;
  node_type: string;
  is_fictional: boolean;
}

export interface GraphEdgeData {
  id: string;
  source: string;
  target: string;
  label: string;
  lead_id: number;
  lead_code: string;
  lead_title: string;
  status: LeadStatus;
  confidence_label: string;
  direct_observation: string;
  hypothesis: string;
  suggested_connection: string;
  is_fictional: boolean;
  is_verified: boolean;
  disclaimer: string;
  supporting_evidence: SupportingEvidence[];
}

export interface GraphData {
  case_id: number;
  case_code: string;
  analysis_mode: string;
  disclaimer: string;
  nodes: Array<{ data: GraphNodeData }>;
  edges: Array<{ data: GraphEdgeData }>;
}

export interface CaseReport {
  generated_at: string;
  case: CaseSummary;
  analysis_mode: string;
  disclaimer: string;
  lead_counts: LeadCounts;
  environments: DemoEnvironment[];
  evidence_records: EvidenceRecord[];
  leads: Lead[];
  review_decisions: ReviewDecision[];
}

export interface ReviewPayload {
  decision: ReviewDecisionType;
  reviewer_name: string;
  rationale: string;
}
