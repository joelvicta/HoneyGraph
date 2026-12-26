import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileText,
  GitBranch,
  LayoutDashboard,
  RotateCcw,
  Search,
  Server,
  ShieldAlert,
} from "lucide-react";
import {
  fetchCaseReport,
  fetchDashboard,
  fetchEnvironments,
  fetchEvents,
  fetchEvidence,
  fetchGraph,
  fetchLeads,
  resetDemo,
  submitLeadReview,
} from "./api";
import { GraphExplorer } from "./components/GraphExplorer";
import type {
  CaseReport,
  DashboardData,
  DemoEnvironment,
  EvidenceRecord,
  GraphData,
  Lead,
  ReviewDecisionType,
  SampleEvent,
} from "./types";

type NavTab =
  | "overview"
  | "graph"
  | "leads"
  | "events"
  | "evidence"
  | "environments"
  | "report";

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [environments, setEnvironments] = useState<DemoEnvironment[]>([]);
  const [events, setEvents] = useState<SampleEvent[]>([]);
  const [evidence, setEvidence] = useState<EvidenceRecord[]>([]);
  const [graph, setGraph] = useState<GraphData | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [report, setReport] = useState<CaseReport | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<string | null>(null);
  const [reviewSubmitting, setReviewSubmitting] = useState<boolean>(false);

  // Event filters
  const [eventQuery, setEventQuery] = useState("");
  const [eventSeverity, setEventSeverity] = useState("all");
  const [eventType, setEventType] = useState("all");
  const [eventEnvId, setEventEnvId] = useState("all");
  const [eventsLoading, setEventsLoading] = useState(false);

  // Evidence filters
  const [evidenceQuery, setEvidenceQuery] = useState("");

  // Lead filter & review form state
  const [leadStatusFilter, setLeadStatusFilter] = useState("all");
  const [reviewerByLead, setReviewerByLead] = useState<Record<number, string>>({});
  const [rationaleByLead, setRationaleByLead] = useState<Record<number, string>>({});
  const [leadFormError, setLeadFormError] = useState<Record<number, string>>({});

  const loadAllCoreData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashData, envData, evdData, graphData, leadsData] = await Promise.all([
        fetchDashboard(),
        fetchEnvironments(),
        fetchEvidence(),
        fetchGraph(),
        fetchLeads(),
      ]);
      setDashboard(dashData);
      setEnvironments(envData);
      setEvidence(evdData);
      setGraph(graphData);
      setLeads(leadsData);

      const [eventsData, reportData] = await Promise.all([
        fetchEvents({}),
        fetchCaseReport(dashData.case.id),
      ]);
      setEvents(eventsData);
      setReport(reportData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load HoneyGraph API data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllCoreData();
  }, [loadAllCoreData]);

  // Reload events when event filters change
  const refreshFilteredEvents = useCallback(async () => {
    setEventsLoading(true);
    try {
      const data = await fetchEvents({
        q: eventQuery,
        severity: eventSeverity,
        event_type: eventType,
        environment_id: eventEnvId,
      });
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to filter events.");
    } finally {
      setEventsLoading(false);
    }
  }, [eventQuery, eventSeverity, eventType, eventEnvId]);

  useEffect(() => {
    if (!dashboard) return;
    refreshFilteredEvents();
  }, [eventQuery, eventSeverity, eventType, eventEnvId, dashboard, refreshFilteredEvents]);

  // Reload evidence when search changes
  useEffect(() => {
    if (!dashboard) return;
    fetchEvidence({ q: evidenceQuery })
      .then(setEvidence)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load evidence."));
  }, [evidenceQuery, dashboard]);

  const handleReviewLead = async (
    leadId: number,
    decision: ReviewDecisionType,
    reviewerName: string,
    rationale: string
  ) => {
    setReviewSubmitting(true);
    setError(null);
    setActionBanner(null);
    try {
      const res = await submitLeadReview(leadId, {
        decision,
        reviewer_name: reviewerName,
        rationale,
      });
      setActionBanner(res.message);

      // Refresh dashboard metrics, graph, leads, and report immediately
      const [dashData, graphData, leadsData] = await Promise.all([
        fetchDashboard(),
        fetchGraph(),
        fetchLeads(leadStatusFilter),
      ]);
      setDashboard(dashData);
      setGraph(graphData);
      setLeads(leadsData);
      const reportData = await fetchCaseReport(dashData.case.id);
      setReport(reportData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit review decision.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleLeadCardAction = async (leadId: number, decision: ReviewDecisionType) => {
    const reviewer = (reviewerByLead[leadId] ?? "Inspector Demo").trim();
    const rationale = (rationaleByLead[leadId] ?? "").trim();

    if (reviewer.length < 2) {
      setLeadFormError((prev) => ({
        ...prev,
        [leadId]: "Reviewer name must be at least 2 characters.",
      }));
      return;
    }
    if (rationale.length < 3) {
      setLeadFormError((prev) => ({
        ...prev,
        [leadId]: "Please enter a rationale (at least 3 characters).",
      }));
      return;
    }
    setLeadFormError((prev) => ({ ...prev, [leadId]: "" }));
    await handleReviewLead(leadId, decision, reviewer, rationale);
    setRationaleByLead((prev) => ({ ...prev, [leadId]: "" }));
  };

  const handleLeadFilterChange = async (status: string) => {
    setLeadStatusFilter(status);
    try {
      const data = await fetchLeads(status);
      setLeads(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to filter leads.");
    }
  };

  const handleDemoReset = async () => {
    setLoading(true);
    setError(null);
    setActionBanner(null);
    try {
      const res = await resetDemo();
      await loadAllCoreData();
      setActionBanner(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset local demo.");
      setLoading(false);
    }
  };

  const handleExportJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.case.case_code}_report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportMarkdown = () => {
    if (!report) return;
    const lines = [
      `# HoneyGraph Case Report — ${report.case.case_code}`,
      ``,
      `**Title:** ${report.case.title}`,
      `**Analysis Mode:** ${report.analysis_mode}`,
      `**Generated At:** ${report.generated_at}`,
      ``,
      `> **DISCLAIMER:** ${report.disclaimer}`,
      ``,
      `## Lead Triage Metrics`,
      `- Total Leads: ${report.lead_counts.total}`,
      `- Pending: ${report.lead_counts.pending}`,
      `- Confirmed: ${report.lead_counts.confirmed}`,
      `- Dismissed: ${report.lead_counts.dismissed}`,
      `- Deferred: ${report.lead_counts.deferred}`,
      ``,
      `## Review Decisions (${report.review_decisions.length})`,
      ...report.review_decisions.map(
        (d) =>
          `- **Lead #${d.lead_id}** | Decision: \`${d.decision}\` | Reviewer: ${d.reviewer_name} | Rationale: ${d.rationale} | At: ${d.decided_at}`
      ),
      ``,
      `## Fictional Leads`,
      ...report.leads.map(
        (l) =>
          `### ${l.lead_code}: ${l.title} [${l.status.toUpperCase()}]\n` +
          `- **Direct Observation:** ${l.direct_observation}\n` +
          `- **Simulated Hypothesis (Unverified):** ${l.hypothesis}\n` +
          `- **Supporting Records:** ${l.supporting_evidence.map((s) => s.evidence.record_code).join(", ")}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.case.case_code}_report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode; count?: number }> = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard size={17} /> },
    { id: "graph", label: "Graph Explorer", icon: <GitBranch size={17} />, count: graph?.edges.length },
    {
      id: "leads",
      label: "Leads & Review",
      icon: <ShieldAlert size={17} />,
      count: dashboard?.lead_counts.pending,
    },
    { id: "events", label: "Events", icon: <Activity size={17} />, count: dashboard?.event_count },
    { id: "evidence", label: "Evidence", icon: <Database size={17} />, count: dashboard?.evidence_count },
    { id: "environments", label: "Environments", icon: <Server size={17} />, count: dashboard?.environment_count },
    { id: "report", label: "Case Report", icon: <FileText size={17} /> },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">HG</div>
          <div>
            <div className="brand-title">HoneyGraph</div>
            <div className="brand-subtitle">TN Police Hackathon 2026</div>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-btn ${activeTab === item.id ? "active" : ""}`}
              onClick={() => setActiveTab(item.id)}
            >
              <span className="nav-btn-left">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.count !== undefined && <span className="nav-badge">{item.count}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div>
            <strong>Mode:</strong> {dashboard?.analysis_mode ?? "Simulated"}
          </div>
          <div>All sample findings are fictional and unverified.</div>
          <button type="button" className="btn" onClick={handleDemoReset} disabled={loading}>
            <RotateCcw size={14} />
            Reset Local Demo
          </button>
        </div>
      </aside>

      <div className="main-area">
        <div className="sim-banner">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <AlertTriangle size={18} />
            <span>
              {dashboard?.simulation_notice ??
                "SIMULATED PROTOTYPE: All case data and leads are fictional and unverified. Never treat a suggested connection as proof of identity."}
            </span>
          </div>
          <span className="sim-pill">Simulated • Fictional & Unverified</span>
        </div>

        <main className="content">
          {actionBanner && (
            <div
              className="card"
              style={{
                borderColor: "rgba(16, 185, 129, 0.5)",
                background: "rgba(16, 185, 129, 0.1)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 16px",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 8, color: "#6ee7b7" }}>
                <CheckCircle2 size={18} />
                {actionBanner}
              </span>
              <button type="button" className="btn" onClick={() => setActionBanner(null)}>
                Close
              </button>
            </div>
          )}

          {error && (
            <div className="state-box state-error">
              <strong>API Error:</strong> {error}{" "}
              <button
                type="button"
                className="btn"
                style={{ marginLeft: 12 }}
                onClick={loadAllCoreData}
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="state-box">Loading HoneyGraph fictional case workspace from API...</div>
          ) : !dashboard ? (
            <div className="state-box">No case data available.</div>
          ) : (
            <>
              {activeTab === "overview" && (
                <>
                  <div className="page-header">
                    <div>
                      <div className="mono" style={{ color: "var(--accent)" }}>
                        {dashboard.case.case_code} • {dashboard.analysis_mode} Mode
                      </div>
                      <h1>{dashboard.case.title}</h1>
                      <p>{dashboard.case.summary}</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setActiveTab("graph")}
                    >
                      <GitBranch size={16} />
                      Open Graph Explorer
                    </button>
                  </div>

                  <div className="metrics-grid">
                    <div className="metric-card">
                      <div className="metric-label">Total Fictional Leads</div>
                      <div className="metric-value">{dashboard.lead_counts.total}</div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-label">Pending Review</div>
                      <div className="metric-value" style={{ color: "#7dd3fc" }}>
                        {dashboard.lead_counts.pending}
                      </div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-label">Confirmed</div>
                      <div className="metric-value" style={{ color: "#6ee7b7" }}>
                        {dashboard.lead_counts.confirmed}
                      </div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-label">Dismissed</div>
                      <div className="metric-value" style={{ color: "#cbd5e1" }}>
                        {dashboard.lead_counts.dismissed}
                      </div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-label">Deferred</div>
                      <div className="metric-value" style={{ color: "#fcd34d" }}>
                        {dashboard.lead_counts.deferred}
                      </div>
                    </div>
                  </div>

                  <div className="two-col">
                    <div className="card">
                      <h2>Recent Simulated Events ({dashboard.event_count})</h2>
                      {dashboard.recent_events.length === 0 ? (
                        <div className="state-box">No simulated events recorded.</div>
                      ) : (
                        <div className="table-wrap">
                          <table>
                            <thead>
                              <tr>
                                <th>Code</th>
                                <th>Severity</th>
                                <th>Summary (Fictional)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dashboard.recent_events.map((ev) => (
                                <tr key={ev.id}>
                                  <td className="mono">{ev.event_code}</td>
                                  <td>
                                    <span className={`badge badge-${ev.severity}`}>{ev.severity}</span>
                                  </td>
                                  <td>{ev.summary}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <div className="card">
                      <h2>Recent Review Decisions</h2>
                      {dashboard.recent_decisions.length === 0 ? (
                        <div className="state-box">
                          No review decisions yet. Inspect a graph edge or visit Leads & Review to
                          confirm, dismiss, or defer a fictional lead.
                        </div>
                      ) : (
                        <div className="table-wrap">
                          <table>
                            <thead>
                              <tr>
                                <th>Lead ID</th>
                                <th>Decision</th>
                                <th>Reviewer</th>
                                <th>Rationale</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dashboard.recent_decisions.map((dec) => (
                                <tr key={dec.id}>
                                  <td className="mono">#{dec.lead_id}</td>
                                  <td>
                                    <span
                                      className={`badge badge-${
                                        dec.decision === "confirm"
                                          ? "confirmed"
                                          : dec.decision === "dismiss"
                                          ? "dismissed"
                                          : "deferred"
                                      }`}
                                    >
                                      {dec.decision}
                                    </span>
                                  </td>
                                  <td>{dec.reviewer_name}</td>
                                  <td>{dec.rationale}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {activeTab === "graph" && graph && (
                <GraphExplorer
                  graph={graph}
                  onReviewLead={handleReviewLead}
                  reviewSubmitting={reviewSubmitting}
                />
              )}

              {activeTab === "leads" && (
                <>
                  <div className="page-header">
                    <div>
                      <h1>Fictional Leads & Human Triage</h1>
                      <p>
                        Direct observations are separated from simulated hypotheses. Suggested
                        connections are unverified and never proof of identity.
                      </p>
                    </div>
                    <div className="toolbar">
                      <select
                        className="select"
                        value={leadStatusFilter}
                        onChange={(e) => handleLeadFilterChange(e.target.value)}
                      >
                        <option value="all">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="dismissed">Dismissed</option>
                        <option value="deferred">Deferred</option>
                      </select>
                    </div>
                  </div>

                  {leads.length === 0 ? (
                    <div className="state-box">No leads match the selected status filter.</div>
                  ) : (
                    leads.map((lead) => (
                      <div key={lead.id} className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                          <div>
                            <span className="mono" style={{ color: "var(--accent)" }}>
                              {lead.lead_code} • {lead.suggested_connection}
                            </span>
                            <h2 style={{ margin: "4px 0 0" }}>{lead.title}</h2>
                          </div>
                          <div className="toolbar">
                            <span className="badge badge-fictional">Fictional & Unverified</span>
                            <span className={`badge badge-${lead.status}`}>{lead.status}</span>
                          </div>
                        </div>

                        <div className="callout callout-observation">
                          <strong>Direct Observation:</strong> {lead.direct_observation}
                        </div>
                        <div className="callout callout-hypothesis">
                          <strong>Simulated Hypothesis (Unverified):</strong> {lead.hypothesis}
                        </div>

                        <div style={{ fontSize: "0.84rem" }}>
                          <strong>Supporting Records:</strong>{" "}
                          {lead.supporting_evidence.map((s) => (
                            <span
                              key={s.evidence.id}
                              className="badge badge-pending"
                              style={{ marginRight: 6 }}
                            >
                              {s.evidence.record_code}: {s.evidence.title}
                            </span>
                          ))}
                        </div>

                        <div className="toolbar" style={{ paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                          <input
                            className="input"
                            placeholder="Reviewer name"
                            value={reviewerByLead[lead.id] ?? "Inspector Demo"}
                            onChange={(e) =>
                              setReviewerByLead((prev) => ({ ...prev, [lead.id]: e.target.value }))
                            }
                          />
                          <input
                            className="input"
                            style={{ flex: 1, minWidth: 220 }}
                            placeholder="Enter review rationale (required)..."
                            value={rationaleByLead[lead.id] ?? ""}
                            onChange={(e) =>
                              setRationaleByLead((prev) => ({ ...prev, [lead.id]: e.target.value }))
                            }
                          />
                          <button
                            type="button"
                            className="btn btn-confirm"
                            disabled={reviewSubmitting}
                            onClick={() => handleLeadCardAction(lead.id, "confirm")}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            className="btn btn-dismiss"
                            disabled={reviewSubmitting}
                            onClick={() => handleLeadCardAction(lead.id, "dismiss")}
                          >
                            Dismiss
                          </button>
                          <button
                            type="button"
                            className="btn btn-defer"
                            disabled={reviewSubmitting}
                            onClick={() => handleLeadCardAction(lead.id, "defer")}
                          >
                            Defer
                          </button>
                        </div>
                        {leadFormError[lead.id] && (
                          <div style={{ color: "#fca5a5", fontSize: "0.82rem" }}>
                            {leadFormError[lead.id]}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </>
              )}

              {activeTab === "events" && (
                <div className="card">
                  <div className="page-header" style={{ marginBottom: 14 }}>
                    <div>
                      <h1>Simulated Sample Events</h1>
                      <p>Search and filter fictional telemetry events from local demo environments.</p>
                    </div>
                  </div>

                  <div className="toolbar" style={{ marginBottom: 14 }}>
                    <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
                      <Search
                        size={15}
                        style={{
                          position: "absolute",
                          left: 10,
                          top: "50%",
                          transform: "translateY(-50%)",
                          color: "var(--text-muted)",
                        }}
                      />
                      <input
                        className="input"
                        style={{ width: "100%", paddingLeft: 32 }}
                        placeholder="Search code, indicator, or summary..."
                        value={eventQuery}
                        onChange={(e) => setEventQuery(e.target.value)}
                      />
                    </div>
                    <select
                      className="select"
                      value={eventSeverity}
                      onChange={(e) => setEventSeverity(e.target.value)}
                    >
                      <option value="all">All Severities</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                    <select
                      className="select"
                      value={eventType}
                      onChange={(e) => setEventType(e.target.value)}
                    >
                      <option value="all">All Event Types</option>
                      <option value="credential_lure">credential_lure</option>
                      <option value="payload_fetch">payload_fetch</option>
                      <option value="vpa_probe">vpa_probe</option>
                      <option value="token_reuse">token_reuse</option>
                      <option value="dns_beacon">dns_beacon</option>
                    </select>
                    <select
                      className="select"
                      value={eventEnvId}
                      onChange={(e) => setEventEnvId(e.target.value)}
                    >
                      <option value="all">All Environments</option>
                      {environments.map((env) => (
                        <option key={env.id} value={String(env.id)}>
                          {env.env_code}
                        </option>
                      ))}
                    </select>
                  </div>

                  {eventsLoading ? (
                    <div className="state-box">Filtering simulated events...</div>
                  ) : events.length === 0 ? (
                    <div className="state-box">No simulated events match your search or filter.</div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Event</th>
                            <th>Timestamp</th>
                            <th>Type</th>
                            <th>Severity</th>
                            <th>Source → Target (Fictional)</th>
                            <th>Summary</th>
                          </tr>
                        </thead>
                        <tbody>
                          {events.map((ev) => (
                            <tr key={ev.id}>
                              <td className="mono">{ev.event_code}</td>
                              <td>{formatDate(ev.timestamp)}</td>
                              <td className="mono">{ev.event_type}</td>
                              <td>
                                <span className={`badge badge-${ev.severity}`}>{ev.severity}</span>
                              </td>
                              <td className="mono">
                                {ev.source_indicator} → {ev.target_indicator}
                              </td>
                              <td>{ev.summary}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "evidence" && (
                <div className="card">
                  <div className="page-header" style={{ marginBottom: 14 }}>
                    <div>
                      <h1>Fictional Evidence Records</h1>
                      <p>All records below are synthetic demo artifacts marked Fictional & Unverified.</p>
                    </div>
                    <input
                      className="input"
                      placeholder="Search evidence..."
                      value={evidenceQuery}
                      onChange={(e) => setEvidenceQuery(e.target.value)}
                    />
                  </div>
                  {evidence.length === 0 ? (
                    <div className="state-box">No fictional evidence records found.</div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Code</th>
                            <th>Title</th>
                            <th>Category</th>
                            <th>Observation Detail</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {evidence.map((rec) => (
                            <tr key={rec.id}>
                              <td className="mono">{rec.record_code}</td>
                              <td>{rec.title}</td>
                              <td>{rec.category}</td>
                              <td>
                                <div>{rec.observation_detail}</div>
                                <div className="mono" style={{ color: "var(--text-muted)", marginTop: 4 }}>
                                  {rec.integrity_hash}
                                </div>
                              </td>
                              <td>
                                <span className="badge badge-fictional">Fictional / Unverified</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "environments" && (
                <div className="card">
                  <h1>Simulated Demo Environments</h1>
                  <p style={{ color: "var(--text-muted)" }}>
                    Offline replay sandboxes only — no live honeypot deployment or network monitoring.
                  </p>
                  {environments.length === 0 ? (
                    <div className="state-box">No demo environments configured.</div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Code</th>
                            <th>Name</th>
                            <th>Type</th>
                            <th>Scope</th>
                            <th>Status</th>
                            <th>Description</th>
                          </tr>
                        </thead>
                        <tbody>
                          {environments.map((env) => (
                            <tr key={env.id}>
                              <td className="mono">{env.env_code}</td>
                              <td>{env.name}</td>
                              <td>{env.env_type}</td>
                              <td>
                                <span className="badge badge-confirmed">
                                  {env.is_local_demo ? "Local Demo Only" : "External"}
                                </span>
                              </td>
                              <td>
                                <span className="badge badge-pending">{env.status}</span>
                              </td>
                              <td>{env.description}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "report" && report && (
                <div className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div className="page-header">
                    <div>
                      <div className="mono" style={{ color: "var(--accent)" }}>
                        {report.case.case_code} • Generated {formatDate(report.generated_at)}
                      </div>
                      <h1>Case Triage Report</h1>
                      <p>{report.disclaimer}</p>
                    </div>
                    <div className="toolbar">
                      <button type="button" className="btn btn-primary" onClick={handleExportJson}>
                        <Download size={16} />
                        Export JSON Report
                      </button>
                      <button type="button" className="btn" onClick={handleExportMarkdown}>
                        <Download size={16} />
                        Export Markdown
                      </button>
                    </div>
                  </div>

                  <div className="metrics-grid">
                    <div className="metric-card">
                      <div className="metric-label">Total Leads</div>
                      <div className="metric-value">{report.lead_counts.total}</div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-label">Confirmed</div>
                      <div className="metric-value" style={{ color: "#6ee7b7" }}>
                        {report.lead_counts.confirmed}
                      </div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-label">Dismissed</div>
                      <div className="metric-value" style={{ color: "#cbd5e1" }}>
                        {report.lead_counts.dismissed}
                      </div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-label">Deferred</div>
                      <div className="metric-value" style={{ color: "#fcd34d" }}>
                        {report.lead_counts.deferred}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h2>Persisted Review Decisions ({report.review_decisions.length})</h2>
                    {report.review_decisions.length === 0 ? (
                      <div className="state-box">No review decisions recorded yet.</div>
                    ) : (
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Decision ID</th>
                              <th>Lead ID</th>
                              <th>Decision</th>
                              <th>Reviewer</th>
                              <th>Rationale</th>
                              <th>Timestamp</th>
                            </tr>
                          </thead>
                          <tbody>
                            {report.review_decisions.map((d) => (
                              <tr key={d.id}>
                                <td className="mono">#{d.id}</td>
                                <td className="mono">Lead #{d.lead_id}</td>
                                <td>
                                  <span
                                    className={`badge badge-${
                                      d.decision === "confirm"
                                        ? "confirmed"
                                        : d.decision === "dismiss"
                                        ? "dismissed"
                                        : "deferred"
                                    }`}
                                  >
                                    {d.decision}
                                  </span>
                                </td>
                                <td>{d.reviewer_name}</td>
                                <td>{d.rationale}</td>
                                <td>{formatDate(d.decided_at)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
