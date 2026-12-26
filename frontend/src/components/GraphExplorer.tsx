import React, { useEffect, useRef, useState } from "react";
import cytoscape from "cytoscape";
import type { GraphData, GraphEdgeData, ReviewDecisionType } from "../types";

interface GraphExplorerProps {
  graph: GraphData;
  onReviewLead: (
    leadId: number,
    decision: ReviewDecisionType,
    reviewerName: string,
    rationale: string
  ) => Promise<void>;
  reviewSubmitting: boolean;
}

const EDGE_COLORS: Record<string, string> = {
  pending: "#38bdf8",
  confirmed: "#10b981",
  dismissed: "#64748b",
  deferred: "#f59e0b",
};

const NODE_COLORS: Record<string, string> = {
  ip_indicator: "#0284c7",
  domain: "#7c3aed",
  device_token: "#d97706",
  vpa_handle: "#059669",
};

export const GraphExplorer: React.FC<GraphExplorerProps> = ({
  graph,
  onReviewLead,
  reviewSubmitting,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<GraphEdgeData | null>(
    graph.edges[0]?.data ?? null
  );
  const [reviewerName, setReviewerName] = useState("Inspector Demo");
  const [rationale, setRationale] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Keep selected edge synced when graph data refreshes after a review
  useEffect(() => {
    if (!selectedEdge) {
      setSelectedEdge(graph.edges[0]?.data ?? null);
      return;
    }
    const updated = graph.edges.find((e) => e.data.id === selectedEdge.id)?.data;
    if (updated) {
      setSelectedEdge(updated);
    }
  }, [graph]);

  useEffect(() => {
    if (!containerRef.current) return;

    const cy = cytoscape({
      container: containerRef.current,
      elements: [
        ...graph.nodes.map((n) => ({ data: n.data })),
        ...graph.edges.map((e) => ({ data: e.data })),
      ],
      style: [
        {
          selector: "node",
          style: {
            label: "data(label)",
            "text-wrap": "wrap",
            "text-valign": "center",
            "text-halign": "center",
            "font-size": "10px",
            color: "#f8fafc",
            "text-outline-width": 2,
            "text-outline-color": "#0b1120",
            width: 56,
            height: 56,
            "border-width": 2,
            "border-color": "#e2e8f0",
            "background-color": (ele) => NODE_COLORS[ele.data("node_type")] ?? "#334155",
          },
        },
        {
          selector: "edge",
          style: {
            width: 3,
            "curve-style": "bezier",
            "target-arrow-shape": "triangle",
            label: "data(label)",
            "font-size": "10px",
            color: "#cbd5e1",
            "text-background-color": "#0b1120",
            "text-background-opacity": 0.85,
            "text-background-padding": "3px",
            "line-color": (ele) => EDGE_COLORS[ele.data("status")] ?? "#38bdf8",
            "target-arrow-color": (ele) => EDGE_COLORS[ele.data("status")] ?? "#38bdf8",
            "line-style": (ele) => (ele.data("status") === "dismissed" ? "dashed" : "solid"),
          },
        },
        {
          selector: "edge:selected",
          style: {
            width: 5,
            "line-color": "#f43f5e",
            "target-arrow-color": "#f43f5e",
          },
        },
      ],
      layout: {
        name: "breadthfirst",
        directed: true,
        padding: 36,
        spacingFactor: 1.45,
      },
    });

    cy.on("tap", "edge", (evt) => {
      const data = evt.target.data() as GraphEdgeData;
      setSelectedEdge(data);
      setFormError(null);
    });

    cyRef.current = cy;
    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, [graph]);

  const handleSelectEdgeFromList = (edgeData: GraphEdgeData) => {
    setSelectedEdge(edgeData);
    setFormError(null);
    if (cyRef.current) {
      cyRef.current.edges().unselect();
      cyRef.current.getElementById(edgeData.id).select();
    }
  };

  const handleAction = async (decision: ReviewDecisionType) => {
    if (!selectedEdge) return;
    if (reviewerName.trim().length < 2) {
      setFormError("Reviewer name must be at least 2 characters.");
      return;
    }
    if (rationale.trim().length < 3) {
      setFormError("Please provide a brief rationale (at least 3 characters).");
      return;
    }
    setFormError(null);
    await onReviewLead(selectedEdge.lead_id, decision, reviewerName.trim(), rationale.trim());
    setRationale("");
  };

  return (
    <div className="graph-layout">
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="page-header">
          <div>
            <h2 style={{ margin: 0 }}>Simulated Link Graph (Cytoscape.js)</h2>
            <p style={{ margin: "4px 0 0", fontSize: "0.84rem", color: "var(--text-muted)" }}>
              Click any edge in the graph or list below to inspect supporting fictional records.
            </p>
          </div>
          <span className="badge badge-fictional">Fictional & Unverified</span>
        </div>

        <div ref={containerRef} className="cy-container" />

        <div className="toolbar" style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
          <span>Edge Status:</span>
          <span className="badge badge-pending">Pending</span>
          <span className="badge badge-confirmed">Confirmed</span>
          <span className="badge badge-dismissed">Dismissed</span>
          <span className="badge badge-deferred">Deferred</span>
        </div>

        <div>
          <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: 6 }}>
            Connections ({graph.edges.length}):
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {graph.edges.map(({ data }) => (
              <button
                key={data.id}
                type="button"
                className="btn"
                style={{
                  borderColor: selectedEdge?.id === data.id ? "var(--accent)" : undefined,
                  background:
                    selectedEdge?.id === data.id ? "rgba(56, 189, 248, 0.14)" : undefined,
                }}
                onClick={() => handleSelectEdgeFromList(data)}
              >
                <span>{data.lead_code}</span>
                <span className={`badge badge-${data.status}`}>{data.status}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {!selectedEdge ? (
          <div className="state-box">Select a graph connection to inspect its supporting records.</div>
        ) : (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <div>
                <div className="mono" style={{ color: "var(--accent)" }}>
                  {selectedEdge.lead_code} • {selectedEdge.confidence_label}
                </div>
                <h3 style={{ margin: "4px 0 0" }}>{selectedEdge.lead_title}</h3>
              </div>
              <span className={`badge badge-${selectedEdge.status}`}>{selectedEdge.status}</span>
            </div>

            <div
              style={{
                padding: "8px 10px",
                borderRadius: 8,
                background: "rgba(245, 158, 11, 0.12)",
                border: "1px solid rgba(245, 158, 11, 0.35)",
                fontSize: "0.8rem",
                color: "#fde68a",
              }}
            >
              {selectedEdge.disclaimer}
            </div>

            <div className="callout callout-observation">
              <strong>Direct Observation (Fictional Record):</strong>
              <div>{selectedEdge.direct_observation}</div>
            </div>

            <div className="callout callout-hypothesis">
              <strong>Simulated Hypothesis (Unverified — Not Proof of Identity):</strong>
              <div>{selectedEdge.hypothesis}</div>
            </div>

            <div>
              <strong>Supporting Records ({selectedEdge.supporting_evidence.length}):</strong>
              {selectedEdge.supporting_evidence.length === 0 ? (
                <div className="state-box" style={{ marginTop: 8 }}>
                  No supporting records linked to this edge.
                </div>
              ) : (
                selectedEdge.supporting_evidence.map((item) => (
                  <div key={item.evidence.id} className="evidence-item">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <span className="mono" style={{ color: "var(--accent)" }}>
                        {item.evidence.record_code} — {item.evidence.title}
                      </span>
                      <span className="badge badge-fictional">Fictional / Unverified</span>
                    </div>
                    <div style={{ fontSize: "0.83rem", marginTop: 4 }}>
                      {item.evidence.observation_detail}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: 4 }}>
                      Relevance: {item.relevance_note}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12, marginTop: "auto" }}>
              <strong style={{ fontSize: "0.88rem" }}>Human Review Decision</strong>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
                <input
                  className="input"
                  placeholder="Reviewer name"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                />
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="Enter review rationale (required)..."
                  value={rationale}
                  onChange={(e) => setRationale(e.target.value)}
                />
                {formError && (
                  <div style={{ color: "#fca5a5", fontSize: "0.82rem" }}>{formError}</div>
                )}
                <div className="toolbar">
                  <button
                    type="button"
                    className="btn btn-confirm"
                    disabled={reviewSubmitting}
                    onClick={() => handleAction("confirm")}
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    className="btn btn-dismiss"
                    disabled={reviewSubmitting}
                    onClick={() => handleAction("dismiss")}
                  >
                    Dismiss
                  </button>
                  <button
                    type="button"
                    className="btn btn-defer"
                    disabled={reviewSubmitting}
                    onClick={() => handleAction("defer")}
                  >
                    Defer
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
