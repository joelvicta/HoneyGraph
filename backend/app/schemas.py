from datetime import datetime
from typing import Any, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class CaseSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    case_code: str
    title: str
    summary: str
    status: str
    analysis_mode: str
    disclaimer: str
    created_at: datetime


class DemoEnvironmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    case_id: int
    env_code: str
    name: str
    env_type: str
    status: str
    is_local_demo: bool
    description: str
    last_event_at: datetime


class SampleEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    case_id: int
    environment_id: int
    event_code: str
    timestamp: datetime
    event_type: str
    severity: str
    source_indicator: str
    target_indicator: str
    summary: str
    raw_payload_json: str
    is_fictional: bool


class EvidenceRecordOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    case_id: int
    record_code: str
    title: str
    category: str
    source_type: str
    observed_at: datetime
    observation_detail: str
    integrity_hash: str
    is_fictional: bool
    is_verified: bool


class SupportingEvidenceOut(BaseModel):
    evidence: EvidenceRecordOut
    relevance_note: str


class ReviewDecisionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    lead_id: int
    case_id: int
    decision: str
    reviewer_name: str
    rationale: str
    decided_at: datetime


class LeadOut(BaseModel):
    id: int
    case_id: int
    lead_code: str
    title: str
    direct_observation: str
    hypothesis: str
    suggested_connection: str
    source_node_id: str
    source_node_label: str
    source_node_type: str
    target_node_id: str
    target_node_label: str
    target_node_type: str
    edge_label: str
    confidence_label: str
    status: str
    is_fictional: bool
    is_verified: bool
    disclaimer: str
    supporting_evidence: list[SupportingEvidenceOut]
    review_decisions: list[ReviewDecisionOut]


class ReviewRequest(BaseModel):
    decision: Literal["confirm", "dismiss", "defer"]
    reviewer_name: str = Field(..., min_length=2, max_length=100)
    rationale: str = Field(..., min_length=3, max_length=1000)

    @field_validator("reviewer_name", "rationale")
    @classmethod
    def strip_and_require_non_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank or whitespace only.")
        return cleaned


class ReviewResponseOut(BaseModel):
    message: str
    lead: LeadOut
    decision_record: ReviewDecisionOut


class LeadCountsOut(BaseModel):
    total: int
    pending: int
    confirmed: int
    dismissed: int
    deferred: int


class DashboardOut(BaseModel):
    case: CaseSummaryOut
    analysis_mode: str
    simulation_notice: str
    lead_counts: LeadCountsOut
    environment_count: int
    event_count: int
    evidence_count: int
    recent_events: list[SampleEventOut]
    recent_decisions: list[ReviewDecisionOut]


class GraphNodeDataOut(BaseModel):
    id: str
    label: str
    node_type: str
    is_fictional: bool = True


class GraphNodeOut(BaseModel):
    data: GraphNodeDataOut


class GraphEdgeDataOut(BaseModel):
    id: str
    source: str
    target: str
    label: str
    lead_id: int
    lead_code: str
    lead_title: str
    status: str
    confidence_label: str
    direct_observation: str
    hypothesis: str
    suggested_connection: str
    is_fictional: bool
    is_verified: bool
    disclaimer: str
    supporting_evidence: list[SupportingEvidenceOut]


class GraphEdgeOut(BaseModel):
    data: GraphEdgeDataOut


class GraphOut(BaseModel):
    case_id: int
    case_code: str
    analysis_mode: str
    disclaimer: str
    nodes: list[GraphNodeOut]
    edges: list[GraphEdgeOut]


class CaseReportOut(BaseModel):
    generated_at: datetime
    case: CaseSummaryOut
    analysis_mode: str
    disclaimer: str
    lead_counts: LeadCountsOut
    environments: list[DemoEnvironmentOut]
    evidence_records: list[EvidenceRecordOut]
    leads: list[LeadOut]
    review_decisions: list[ReviewDecisionOut]


class DemoResetOut(BaseModel):
    message: str
    case_code: str
    lead_counts: LeadCountsOut
    extra: Optional[dict[str, Any]] = None
