from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from .database import Base


def utc_now():
    return datetime.now(timezone.utc)


class Case(Base):
    __tablename__ = "cases"

    id = Column(Integer, primary_key=True, index=True)
    case_code = Column(String(64), unique=True, nullable=False, index=True)
    title = Column(String(200), nullable=False)
    summary = Column(Text, nullable=False)
    status = Column(String(40), nullable=False, default="active")
    analysis_mode = Column(String(40), nullable=False, default="Simulated")
    disclaimer = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    environments = relationship("DemoEnvironment", back_populates="case", cascade="all, delete-orphan")
    events = relationship("SampleEvent", back_populates="case", cascade="all, delete-orphan")
    evidence_records = relationship("EvidenceRecord", back_populates="case", cascade="all, delete-orphan")
    leads = relationship("Lead", back_populates="case", cascade="all, delete-orphan")
    review_decisions = relationship("ReviewDecision", back_populates="case", cascade="all, delete-orphan")


class DemoEnvironment(Base):
    __tablename__ = "demo_environments"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    env_code = Column(String(64), unique=True, nullable=False)
    name = Column(String(120), nullable=False)
    env_type = Column(String(60), nullable=False)
    status = Column(String(40), nullable=False, default="simulated_active")
    is_local_demo = Column(Boolean, nullable=False, default=True)
    description = Column(Text, nullable=False)
    last_event_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    case = relationship("Case", back_populates="environments")
    events = relationship("SampleEvent", back_populates="environment", cascade="all, delete-orphan")


class SampleEvent(Base):
    __tablename__ = "sample_events"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    environment_id = Column(Integer, ForeignKey("demo_environments.id"), nullable=False, index=True)
    event_code = Column(String(64), unique=True, nullable=False, index=True)
    timestamp = Column(DateTime(timezone=True), nullable=False)
    event_type = Column(String(80), nullable=False, index=True)
    severity = Column(String(32), nullable=False, index=True)
    source_indicator = Column(String(160), nullable=False)
    target_indicator = Column(String(160), nullable=False)
    summary = Column(Text, nullable=False)
    raw_payload_json = Column(Text, nullable=False)
    is_fictional = Column(Boolean, nullable=False, default=True)

    case = relationship("Case", back_populates="events")
    environment = relationship("DemoEnvironment", back_populates="events")


class EvidenceRecord(Base):
    __tablename__ = "evidence_records"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    record_code = Column(String(64), unique=True, nullable=False, index=True)
    title = Column(String(200), nullable=False)
    category = Column(String(80), nullable=False, index=True)
    source_type = Column(String(80), nullable=False)
    observed_at = Column(DateTime(timezone=True), nullable=False)
    observation_detail = Column(Text, nullable=False)
    integrity_hash = Column(String(128), nullable=False)
    is_fictional = Column(Boolean, nullable=False, default=True)
    is_verified = Column(Boolean, nullable=False, default=False)

    case = relationship("Case", back_populates="evidence_records")
    lead_links = relationship("LeadEvidence", back_populates="evidence", cascade="all, delete-orphan")


class Lead(Base):
    __tablename__ = "leads"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    lead_code = Column(String(64), unique=True, nullable=False, index=True)
    title = Column(String(200), nullable=False)
    direct_observation = Column(Text, nullable=False)
    hypothesis = Column(Text, nullable=False)
    suggested_connection = Column(String(200), nullable=False)
    source_node_id = Column(String(80), nullable=False)
    source_node_label = Column(String(140), nullable=False)
    source_node_type = Column(String(60), nullable=False)
    target_node_id = Column(String(80), nullable=False)
    target_node_label = Column(String(140), nullable=False)
    target_node_type = Column(String(60), nullable=False)
    edge_label = Column(String(120), nullable=False)
    confidence_label = Column(String(80), nullable=False, default="Simulated / Unverified")
    status = Column(String(32), nullable=False, default="pending", index=True)
    is_fictional = Column(Boolean, nullable=False, default=True)
    is_verified = Column(Boolean, nullable=False, default=False)
    disclaimer = Column(Text, nullable=False)

    case = relationship("Case", back_populates="leads")
    evidence_links = relationship("LeadEvidence", back_populates="lead", cascade="all, delete-orphan")
    review_decisions = relationship("ReviewDecision", back_populates="lead", cascade="all, delete-orphan")


class LeadEvidence(Base):
    __tablename__ = "lead_evidence"

    id = Column(Integer, primary_key=True, index=True)
    lead_id = Column(Integer, ForeignKey("leads.id"), nullable=False, index=True)
    evidence_id = Column(Integer, ForeignKey("evidence_records.id"), nullable=False, index=True)
    relevance_note = Column(Text, nullable=False)

    lead = relationship("Lead", back_populates="evidence_links")
    evidence = relationship("EvidenceRecord", back_populates="lead_links")


class ReviewDecision(Base):
    __tablename__ = "review_decisions"

    id = Column(Integer, primary_key=True, index=True)
    lead_id = Column(Integer, ForeignKey("leads.id"), nullable=False, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    decision = Column(String(32), nullable=False)  # confirm, dismiss, defer
    reviewer_name = Column(String(120), nullable=False)
    rationale = Column(Text, nullable=False)
    decided_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    lead = relationship("Lead", back_populates="review_decisions")
    case = relationship("Case", back_populates="review_decisions")
