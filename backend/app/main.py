from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional
from fastapi import Depends, FastAPI, HTTPException, Query, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from .database import Base, engine, get_db, SessionLocal
from .models import (
    Case,
    DemoEnvironment,
    EvidenceRecord,
    Lead,
    LeadEvidence,
    ReviewDecision,
    SampleEvent,
)
from .schemas import (
    CaseReportOut,
    CaseSummaryOut,
    DashboardOut,
    DemoEnvironmentOut,
    DemoResetOut,
    EvidenceRecordOut,
    GraphEdgeDataOut,
    GraphEdgeOut,
    GraphNodeDataOut,
    GraphNodeOut,
    GraphOut,
    LeadCountsOut,
    LeadOut,
    ReviewDecisionOut,
    ReviewRequest,
    ReviewResponseOut,
    SampleEventOut,
    SupportingEvidenceOut,
)
from .seed import seed_database

DECISION_TO_STATUS = {
    "confirm": "confirmed",
    "dismiss": "dismissed",
    "defer": "deferred",
}

LOCAL_CLIENT_HOSTS = {"127.0.0.1", "::1", "localhost", "testclient"}


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db, force_reset=False)
    finally:
        db.close()
    yield


app = FastAPI(
    title="HoneyGraph API",
    description="TN Police Hackathon 2026 — Simulated Cyber-Forensics & Lead Triage Prototype",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_: Request, exc: RequestValidationError):
    errors = []
    for err in exc.errors():
        loc = ".".join(str(part) for part in err.get("loc", []) if part != "body")
        msg = err.get("msg", "Invalid value")
        errors.append(f"{loc}: {msg}" if loc else msg)
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "detail": "Request validation failed: " + "; ".join(errors),
            "errors": errors,
        },
    )


def _get_active_case(db: Session) -> Case:
    case = db.query(Case).order_by(Case.id.asc()).first()
    if not case:
        raise HTTPException(status_code=404, detail="No fictional demo case found in database.")
    return case


def _compute_lead_counts(leads: list[Lead]) -> LeadCountsOut:
    return LeadCountsOut(
        total=len(leads),
        pending=sum(1 for lead in leads if lead.status == "pending"),
        confirmed=sum(1 for lead in leads if lead.status == "confirmed"),
        dismissed=sum(1 for lead in leads if lead.status == "dismissed"),
        deferred=sum(1 for lead in leads if lead.status == "deferred"),
    )


def _serialize_lead(lead: Lead) -> LeadOut:
    supporting = [
        SupportingEvidenceOut(
            evidence=EvidenceRecordOut.model_validate(link.evidence),
            relevance_note=link.relevance_note,
        )
        for link in sorted(lead.evidence_links, key=lambda l: l.evidence.record_code)
    ]
    decisions = [
        ReviewDecisionOut.model_validate(dec)
        for dec in sorted(lead.review_decisions, key=lambda d: d.decided_at, reverse=True)
    ]
    return LeadOut(
        id=lead.id,
        case_id=lead.case_id,
        lead_code=lead.lead_code,
        title=lead.title,
        direct_observation=lead.direct_observation,
        hypothesis=lead.hypothesis,
        suggested_connection=lead.suggested_connection,
        source_node_id=lead.source_node_id,
        source_node_label=lead.source_node_label,
        source_node_type=lead.source_node_type,
        target_node_id=lead.target_node_id,
        target_node_label=lead.target_node_label,
        target_node_type=lead.target_node_type,
        edge_label=lead.edge_label,
        confidence_label=lead.confidence_label,
        status=lead.status,
        is_fictional=lead.is_fictional,
        is_verified=lead.is_verified,
        disclaimer=lead.disclaimer,
        supporting_evidence=supporting,
        review_decisions=decisions,
    )


@app.get("/api/health")
def health_check():
    return {"status": "ok", "analysis_mode": "Simulated"}


@app.get("/api/dashboard", response_model=DashboardOut)
def get_dashboard(db: Session = Depends(get_db)):
    case = _get_active_case(db)
    leads = db.query(Lead).filter(Lead.case_id == case.id).all()
    env_count = db.query(DemoEnvironment).filter(DemoEnvironment.case_id == case.id).count()
    event_count = db.query(SampleEvent).filter(SampleEvent.case_id == case.id).count()
    evidence_count = db.query(EvidenceRecord).filter(EvidenceRecord.case_id == case.id).count()

    recent_events = (
        db.query(SampleEvent)
        .filter(SampleEvent.case_id == case.id)
        .order_by(SampleEvent.timestamp.desc())
        .limit(5)
        .all()
    )
    recent_decisions = (
        db.query(ReviewDecision)
        .filter(ReviewDecision.case_id == case.id)
        .order_by(ReviewDecision.decided_at.desc())
        .limit(5)
        .all()
    )

    return DashboardOut(
        case=CaseSummaryOut.model_validate(case),
        analysis_mode=case.analysis_mode,
        simulation_notice=case.disclaimer,
        lead_counts=_compute_lead_counts(leads),
        environment_count=env_count,
        event_count=event_count,
        evidence_count=evidence_count,
        recent_events=[SampleEventOut.model_validate(e) for e in recent_events],
        recent_decisions=[ReviewDecisionOut.model_validate(d) for d in recent_decisions],
    )


@app.get("/api/environments", response_model=list[DemoEnvironmentOut])
def get_environments(db: Session = Depends(get_db)):
    case = _get_active_case(db)
    envs = (
        db.query(DemoEnvironment)
        .filter(DemoEnvironment.case_id == case.id)
        .order_by(DemoEnvironment.env_code.asc())
        .all()
    )
    return [DemoEnvironmentOut.model_validate(e) for e in envs]


@app.get("/api/events", response_model=list[SampleEventOut])
def get_events(
    q: Optional[str] = Query(default=None, description="Search term across code, summary, and indicators"),
    severity: Optional[str] = Query(default=None, description="Filter by severity: high, medium, low"),
    event_type: Optional[str] = Query(default=None, description="Filter by event_type"),
    environment_id: Optional[int] = Query(default=None, description="Filter by demo environment ID"),
    db: Session = Depends(get_db),
):
    case = _get_active_case(db)
    query = db.query(SampleEvent).filter(SampleEvent.case_id == case.id)

    if severity and severity.lower() != "all":
        allowed_severities = {"high", "medium", "low"}
        if severity.lower() not in allowed_severities:
            raise HTTPException(
                status_code=422,
                detail=f"Invalid severity '{severity}'. Allowed values: high, medium, low, all.",
            )
        query = query.filter(SampleEvent.severity == severity.lower())

    if event_type and event_type.lower() != "all":
        query = query.filter(SampleEvent.event_type == event_type)

    if environment_id is not None:
        query = query.filter(SampleEvent.environment_id == environment_id)

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                SampleEvent.event_code.ilike(pattern),
                SampleEvent.summary.ilike(pattern),
                SampleEvent.source_indicator.ilike(pattern),
                SampleEvent.target_indicator.ilike(pattern),
                SampleEvent.event_type.ilike(pattern),
            )
        )

    events = query.order_by(SampleEvent.timestamp.desc()).all()
    return [SampleEventOut.model_validate(e) for e in events]


@app.get("/api/evidence", response_model=list[EvidenceRecordOut])
def get_evidence(
    q: Optional[str] = Query(default=None, description="Search term across code, title, detail"),
    category: Optional[str] = Query(default=None, description="Filter by category"),
    db: Session = Depends(get_db),
):
    case = _get_active_case(db)
    query = db.query(EvidenceRecord).filter(EvidenceRecord.case_id == case.id)

    if category and category.lower() != "all":
        query = query.filter(EvidenceRecord.category == category)

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                EvidenceRecord.record_code.ilike(pattern),
                EvidenceRecord.title.ilike(pattern),
                EvidenceRecord.observation_detail.ilike(pattern),
                EvidenceRecord.source_type.ilike(pattern),
            )
        )

    records = query.order_by(EvidenceRecord.record_code.asc()).all()
    return [EvidenceRecordOut.model_validate(r) for r in records]


@app.get("/api/graph", response_model=GraphOut)
def get_graph(db: Session = Depends(get_db)):
    case = _get_active_case(db)
    leads = (
        db.query(Lead)
        .options(joinedload(Lead.evidence_links).joinedload(LeadEvidence.evidence))
        .filter(Lead.case_id == case.id)
        .order_by(Lead.lead_code.asc())
        .all()
    )

    nodes_map: dict[str, GraphNodeOut] = {}
    edges: list[GraphEdgeOut] = []

    for lead in leads:
        if lead.source_node_id not in nodes_map:
            nodes_map[lead.source_node_id] = GraphNodeOut(
                data=GraphNodeDataOut(
                    id=lead.source_node_id,
                    label=lead.source_node_label,
                    node_type=lead.source_node_type,
                    is_fictional=True,
                )
            )
        if lead.target_node_id not in nodes_map:
            nodes_map[lead.target_node_id] = GraphNodeOut(
                data=GraphNodeDataOut(
                    id=lead.target_node_id,
                    label=lead.target_node_label,
                    node_type=lead.target_node_type,
                    is_fictional=True,
                )
            )

        supporting = [
            SupportingEvidenceOut(
                evidence=EvidenceRecordOut.model_validate(link.evidence),
                relevance_note=link.relevance_note,
            )
            for link in sorted(lead.evidence_links, key=lambda l: l.evidence.record_code)
        ]

        edges.append(
            GraphEdgeOut(
                data=GraphEdgeDataOut(
                    id=f"edge-{lead.lead_code.lower()}",
                    source=lead.source_node_id,
                    target=lead.target_node_id,
                    label=lead.edge_label,
                    lead_id=lead.id,
                    lead_code=lead.lead_code,
                    lead_title=lead.title,
                    status=lead.status,
                    confidence_label=lead.confidence_label,
                    direct_observation=lead.direct_observation,
                    hypothesis=lead.hypothesis,
                    suggested_connection=lead.suggested_connection,
                    is_fictional=lead.is_fictional,
                    is_verified=lead.is_verified,
                    disclaimer=lead.disclaimer,
                    supporting_evidence=supporting,
                )
            )
        )

    return GraphOut(
        case_id=case.id,
        case_code=case.case_code,
        analysis_mode=case.analysis_mode,
        disclaimer=case.disclaimer,
        nodes=list(nodes_map.values()),
        edges=edges,
    )


@app.get("/api/leads", response_model=list[LeadOut])
def get_leads(
    status_filter: Optional[str] = Query(default=None, alias="status", description="Filter by lead status"),
    db: Session = Depends(get_db),
):
    case = _get_active_case(db)
    query = (
        db.query(Lead)
        .options(
            joinedload(Lead.evidence_links).joinedload(LeadEvidence.evidence),
            joinedload(Lead.review_decisions),
        )
        .filter(Lead.case_id == case.id)
    )

    if status_filter and status_filter.lower() != "all":
        allowed_statuses = {"pending", "confirmed", "dismissed", "deferred"}
        if status_filter.lower() not in allowed_statuses:
            raise HTTPException(
                status_code=422,
                detail=f"Invalid status '{status_filter}'. Allowed values: pending, confirmed, dismissed, deferred, all.",
            )
        query = query.filter(Lead.status == status_filter.lower())

    leads = query.order_by(Lead.lead_code.asc()).all()
    return [_serialize_lead(lead) for lead in leads]


@app.post("/api/leads/{lead_id}/review", response_model=ReviewResponseOut)
def review_lead(lead_id: int, payload: ReviewRequest, db: Session = Depends(get_db)):
    lead = (
        db.query(Lead)
        .options(
            joinedload(Lead.evidence_links).joinedload(LeadEvidence.evidence),
            joinedload(Lead.review_decisions),
        )
        .filter(Lead.id == lead_id)
        .first()
    )
    if not lead:
        raise HTTPException(status_code=404, detail=f"Lead with id={lead_id} not found.")

    new_status = DECISION_TO_STATUS[payload.decision]
    lead.status = new_status

    decision_record = ReviewDecision(
        lead_id=lead.id,
        case_id=lead.case_id,
        decision=payload.decision,
        reviewer_name=payload.reviewer_name,
        rationale=payload.rationale,
        decided_at=datetime.now(timezone.utc),
    )
    db.add(decision_record)
    db.commit()
    db.refresh(decision_record)
    db.refresh(lead)

    return ReviewResponseOut(
        message=f"Lead {lead.lead_code} marked as {new_status}.",
        lead=_serialize_lead(lead),
        decision_record=ReviewDecisionOut.model_validate(decision_record),
    )


@app.get("/api/cases/{case_id}/report", response_model=CaseReportOut)
def get_case_report(case_id: int, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail=f"Case with id={case_id} not found.")

    envs = (
        db.query(DemoEnvironment)
        .filter(DemoEnvironment.case_id == case.id)
        .order_by(DemoEnvironment.env_code.asc())
        .all()
    )
    evidence_records = (
        db.query(EvidenceRecord)
        .filter(EvidenceRecord.case_id == case.id)
        .order_by(EvidenceRecord.record_code.asc())
        .all()
    )
    leads = (
        db.query(Lead)
        .options(
            joinedload(Lead.evidence_links).joinedload(LeadEvidence.evidence),
            joinedload(Lead.review_decisions),
        )
        .filter(Lead.case_id == case.id)
        .order_by(Lead.lead_code.asc())
        .all()
    )
    decisions = (
        db.query(ReviewDecision)
        .filter(ReviewDecision.case_id == case.id)
        .order_by(ReviewDecision.decided_at.desc())
        .all()
    )

    return CaseReportOut(
        generated_at=datetime.now(timezone.utc),
        case=CaseSummaryOut.model_validate(case),
        analysis_mode=case.analysis_mode,
        disclaimer=case.disclaimer,
        lead_counts=_compute_lead_counts(leads),
        environments=[DemoEnvironmentOut.model_validate(e) for e in envs],
        evidence_records=[EvidenceRecordOut.model_validate(r) for r in evidence_records],
        leads=[_serialize_lead(l) for l in leads],
        review_decisions=[ReviewDecisionOut.model_validate(d) for d in decisions],
    )


@app.post("/api/demo/reset", response_model=DemoResetOut)
def reset_demo(request: Request, db: Session = Depends(get_db)):
    client_host = request.client.host if request.client else ""
    forwarded_for = request.headers.get("x-forwarded-for", "")
    if client_host not in LOCAL_CLIENT_HOSTS or forwarded_for:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo reset is restricted to the local demo environment (localhost only).",
        )

    case = db.query(Case).order_by(Case.id.asc()).first()
    if case:
        envs = db.query(DemoEnvironment).filter(DemoEnvironment.case_id == case.id).all()
        if envs and not all(env.is_local_demo for env in envs):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Demo reset is blocked because non-local environments are present.",
            )

    reset_case = seed_database(db, force_reset=True)
    leads = db.query(Lead).filter(Lead.case_id == reset_case.id).all()

    return DemoResetOut(
        message="Local demo database has been reset to initial fictional seed data.",
        case_code=reset_case.case_code,
        lead_counts=_compute_lead_counts(leads),
    )
