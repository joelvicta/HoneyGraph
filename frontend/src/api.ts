import {
  INITIAL_LEADS,
  SAMPLE_CASE,
  SAMPLE_ENVIRONMENTS,
  SAMPLE_EVENTS,
  SAMPLE_EVIDENCE,
  SIMULATION_DISCLAIMER,
} from "./sampleData";
import type {
  CaseReport,
  DashboardData,
  DemoEnvironment,
  EvidenceRecord,
  GraphData,
  GraphEdgeData,
  GraphNodeData,
  Lead,
  LeadCounts,
  LeadStatus,
  ReviewDecision,
  ReviewDecisionType,
  ReviewPayload,
  SampleEvent,
} from "./types";

const STORAGE_KEY = "honeygraph_demo_reviews_v1";

const DECISION_TO_STATUS: Record<ReviewDecisionType, LeadStatus> = {
  confirm: "confirmed",
  dismiss: "dismissed",
  defer: "deferred",
};

function readStoredDecisions(): ReviewDecision[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ReviewDecision[]) : [];
  } catch {
    return [];
  }
}

function writeStoredDecisions(decisions: ReviewDecision[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(decisions));
  } catch {
    // Ignore storage quota / private-mode errors gracefully
  }
}

function getHydratedLeads(): Lead[] {
  const decisions = readStoredDecisions();
  return INITIAL_LEADS.map((lead) => {
    const leadDecisions = decisions
      .filter((d) => d.lead_id === lead.id)
      .sort((a, b) => new Date(b.decided_at).getTime() - new Date(a.decided_at).getTime());

    const latest = leadDecisions[0];
    const status: LeadStatus = latest ? DECISION_TO_STATUS[latest.decision] : "pending";

    return {
      ...lead,
      status,
      review_decisions: leadDecisions,
    };
  });
}

function computeLeadCounts(leads: Lead[]): LeadCounts {
  return {
    total: leads.length,
    pending: leads.filter((l) => l.status === "pending").length,
    confirmed: leads.filter((l) => l.status === "confirmed").length,
    dismissed: leads.filter((l) => l.status === "dismissed").length,
    deferred: leads.filter((l) => l.status === "deferred").length,
  };
}

export async function fetchDashboard(): Promise<DashboardData> {
  const leads = getHydratedLeads();
  const decisions = readStoredDecisions().sort(
    (a, b) => new Date(b.decided_at).getTime() - new Date(a.decided_at).getTime()
  );
  const recentEvents = [...SAMPLE_EVENTS]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 5);

  return {
    case: SAMPLE_CASE,
    analysis_mode: SAMPLE_CASE.analysis_mode,
    simulation_notice: SIMULATION_DISCLAIMER,
    lead_counts: computeLeadCounts(leads),
    environment_count: SAMPLE_ENVIRONMENTS.length,
    event_count: SAMPLE_EVENTS.length,
    evidence_count: SAMPLE_EVIDENCE.length,
    recent_events: recentEvents,
    recent_decisions: decisions.slice(0, 5),
  };
}

export async function fetchEnvironments(): Promise<DemoEnvironment[]> {
  return [...SAMPLE_ENVIRONMENTS].sort((a, b) => a.env_code.localeCompare(b.env_code));
}

export async function fetchEvents(params: {
  q?: string;
  severity?: string;
  event_type?: string;
  environment_id?: string;
}): Promise<SampleEvent[]> {
  let result = [...SAMPLE_EVENTS];

  if (params.severity && params.severity !== "all") {
    result = result.filter((e) => e.severity === params.severity);
  }
  if (params.event_type && params.event_type !== "all") {
    result = result.filter((e) => e.event_type === params.event_type);
  }
  if (params.environment_id && params.environment_id !== "all") {
    const envIdNum = Number(params.environment_id);
    if (!Number.isNaN(envIdNum)) {
      result = result.filter((e) => e.environment_id === envIdNum);
    }
  }
  if (params.q && params.q.trim()) {
    const needle = params.q.trim().toLowerCase();
    result = result.filter(
      (e) =>
        e.event_code.toLowerCase().includes(needle) ||
        e.summary.toLowerCase().includes(needle) ||
        e.source_indicator.toLowerCase().includes(needle) ||
        e.target_indicator.toLowerCase().includes(needle) ||
        e.event_type.toLowerCase().includes(needle)
    );
  }

  return result.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

export async function fetchEvidence(params?: {
  q?: string;
  category?: string;
}): Promise<EvidenceRecord[]> {
  let result = [...SAMPLE_EVIDENCE];

  if (params?.category && params.category !== "all") {
    result = result.filter((r) => r.category === params.category);
  }
  if (params?.q && params.q.trim()) {
    const needle = params.q.trim().toLowerCase();
    result = result.filter(
      (r) =>
        r.record_code.toLowerCase().includes(needle) ||
        r.title.toLowerCase().includes(needle) ||
        r.observation_detail.toLowerCase().includes(needle) ||
        r.source_type.toLowerCase().includes(needle)
    );
  }

  return result.sort((a, b) => a.record_code.localeCompare(b.record_code));
}

export async function fetchGraph(): Promise<GraphData> {
  const leads = getHydratedLeads();
  const nodesMap = new Map<string, { data: GraphNodeData }>();
  const edges: Array<{ data: GraphEdgeData }> = [];

  for (const lead of leads) {
    if (!nodesMap.has(lead.source_node_id)) {
      nodesMap.set(lead.source_node_id, {
        data: {
          id: lead.source_node_id,
          label: lead.source_node_label,
          node_type: lead.source_node_type,
          is_fictional: true,
        },
      });
    }
    if (!nodesMap.has(lead.target_node_id)) {
      nodesMap.set(lead.target_node_id, {
        data: {
          id: lead.target_node_id,
          label: lead.target_node_label,
          node_type: lead.target_node_type,
          is_fictional: true,
        },
      });
    }

    edges.push({
      data: {
        id: `edge-${lead.lead_code.toLowerCase()}`,
        source: lead.source_node_id,
        target: lead.target_node_id,
        label: lead.edge_label,
        lead_id: lead.id,
        lead_code: lead.lead_code,
        lead_title: lead.title,
        status: lead.status,
        confidence_label: lead.confidence_label,
        direct_observation: lead.direct_observation,
        hypothesis: lead.hypothesis,
        suggested_connection: lead.suggested_connection,
        is_fictional: lead.is_fictional,
        is_verified: lead.is_verified,
        disclaimer: lead.disclaimer,
        supporting_evidence: lead.supporting_evidence,
      },
    });
  }

  return {
    case_id: SAMPLE_CASE.id,
    case_code: SAMPLE_CASE.case_code,
    analysis_mode: SAMPLE_CASE.analysis_mode,
    disclaimer: SIMULATION_DISCLAIMER,
    nodes: Array.from(nodesMap.values()),
    edges,
  };
}

export async function fetchLeads(status?: string): Promise<Lead[]> {
  const leads = getHydratedLeads();
  if (status && status !== "all") {
    return leads.filter((l) => l.status === status);
  }
  return leads;
}

export async function submitLeadReview(
  leadId: number,
  payload: ReviewPayload
): Promise<{ message: string; lead: Lead; decision_record: ReviewDecision }> {
  const reviewer = payload.reviewer_name.trim();
  const rationale = payload.rationale.trim();
  if (reviewer.length < 2) {
    throw new Error("Reviewer name must be at least 2 characters.");
  }
  if (rationale.length < 3) {
    throw new Error("Rationale must be at least 3 characters.");
  }

  const targetLead = INITIAL_LEADS.find((l) => l.id === leadId);
  if (!targetLead) {
    throw new Error(`Lead #${leadId} not found.`);
  }

  const existing = readStoredDecisions();
  const nextId = existing.reduce((max, d) => Math.max(max, d.id), 0) + 1;

  const decisionRecord: ReviewDecision = {
    id: nextId,
    lead_id: leadId,
    case_id: SAMPLE_CASE.id,
    decision: payload.decision,
    reviewer_name: reviewer,
    rationale,
    decided_at: new Date().toISOString(),
  };

  writeStoredDecisions([decisionRecord, ...existing]);

  const updatedLead = getHydratedLeads().find((l) => l.id === leadId)!;
  return {
    message: `Lead ${updatedLead.lead_code} marked as ${updatedLead.status} (saved in browser local storage).`,
    lead: updatedLead,
    decision_record: decisionRecord,
  };
}

export async function fetchCaseReport(caseId: number): Promise<CaseReport> {
  if (caseId !== SAMPLE_CASE.id) {
    throw new Error(`Case #${caseId} not found.`);
  }

  const leads = getHydratedLeads();
  const decisions = readStoredDecisions().sort(
    (a, b) => new Date(b.decided_at).getTime() - new Date(a.decided_at).getTime()
  );

  return {
    generated_at: new Date().toISOString(),
    case: SAMPLE_CASE,
    analysis_mode: SAMPLE_CASE.analysis_mode,
    disclaimer: SIMULATION_DISCLAIMER,
    lead_counts: computeLeadCounts(leads),
    environments: [...SAMPLE_ENVIRONMENTS],
    evidence_records: [...SAMPLE_EVIDENCE],
    leads,
    review_decisions: decisions,
  };
}

export async function resetDemo(): Promise<{
  message: string;
  case_code: string;
  lead_counts: LeadCounts;
}> {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }

  const leads = getHydratedLeads();
  return {
    message: "Local demo data restored to initial fictional sample dataset.",
    case_code: SAMPLE_CASE.case_code,
    lead_counts: computeLeadCounts(leads),
  };
}
