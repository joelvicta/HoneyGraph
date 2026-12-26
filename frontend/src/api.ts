import type {
  CaseReport,
  DashboardData,
  DemoEnvironment,
  EvidenceRecord,
  GraphData,
  Lead,
  LeadCounts,
  ReviewDecision,
  ReviewPayload,
  SampleEvent,
} from "./types";

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = await response.json();
      if (body && typeof body.detail === "string") {
        message = body.detail;
      }
    } catch {
      // keep fallback message
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export function fetchDashboard(): Promise<DashboardData> {
  return requestJson<DashboardData>("/api/dashboard");
}

export function fetchEnvironments(): Promise<DemoEnvironment[]> {
  return requestJson<DemoEnvironment[]>("/api/environments");
}

export function fetchEvents(params: {
  q?: string;
  severity?: string;
  event_type?: string;
  environment_id?: string;
}): Promise<SampleEvent[]> {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set("q", params.q.trim());
  if (params.severity && params.severity !== "all") search.set("severity", params.severity);
  if (params.event_type && params.event_type !== "all") search.set("event_type", params.event_type);
  if (params.environment_id && params.environment_id !== "all") {
    search.set("environment_id", params.environment_id);
  }
  const qs = search.toString();
  return requestJson<SampleEvent[]>(`/api/events${qs ? `?${qs}` : ""}`);
}

export function fetchEvidence(params?: { q?: string; category?: string }): Promise<EvidenceRecord[]> {
  const search = new URLSearchParams();
  if (params?.q?.trim()) search.set("q", params.q.trim());
  if (params?.category && params.category !== "all") search.set("category", params.category);
  const qs = search.toString();
  return requestJson<EvidenceRecord[]>(`/api/evidence${qs ? `?${qs}` : ""}`);
}

export function fetchGraph(): Promise<GraphData> {
  return requestJson<GraphData>("/api/graph");
}

export function fetchLeads(status?: string): Promise<Lead[]> {
  const qs = status && status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
  return requestJson<Lead[]>(`/api/leads${qs}`);
}

export function submitLeadReview(
  leadId: number,
  payload: ReviewPayload
): Promise<{ message: string; lead: Lead; decision_record: ReviewDecision }> {
  return requestJson(`/api/leads/${leadId}/review`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchCaseReport(caseId: number): Promise<CaseReport> {
  return requestJson<CaseReport>(`/api/cases/${caseId}/report`);
}

export function resetDemo(): Promise<{
  message: string;
  case_code: string;
  lead_counts: LeadCounts;
}> {
  return requestJson("/api/demo/reset", { method: "POST" });
}
