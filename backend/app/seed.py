import json
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from .models import (
    Case,
    DemoEnvironment,
    EvidenceRecord,
    Lead,
    LeadEvidence,
    ReviewDecision,
    SampleEvent,
)

SIMULATION_DISCLAIMER = (
    "SIMULATED HACKATHON PROTOTYPE: All case data, events, evidence records, and "
    "graph leads are 100% FICTIONAL and UNVERIFIED. Suggested connections represent "
    "prewritten analytical hypotheses and MUST NEVER be treated as proof of identity."
)


def seed_database(db: Session, force_reset: bool = False) -> Case:
    existing_case = db.query(Case).first()
    if existing_case and not force_reset:
        return existing_case

    if force_reset:
        db.query(ReviewDecision).delete()
        db.query(LeadEvidence).delete()
        db.query(Lead).delete()
        db.query(EvidenceRecord).delete()
        db.query(SampleEvent).delete()
        db.query(DemoEnvironment).delete()
        db.query(Case).delete()
        db.commit()

    case = Case(
        case_code="TNPH-2026-DEMO-01",
        title="Operation Kaveri Decoy — Fictional Financial Lure Cluster",
        summary=(
            "Fictional training case for TN Police Hackathon 2026 demonstrating how "
            "simulated decoy telemetry, synthetic evidence records, and human-in-the-loop "
            "lead review can be triaged without live network monitoring or real PII."
        ),
        status="active",
        analysis_mode="Simulated",
        disclaimer=SIMULATION_DISCLAIMER,
        created_at=datetime(2026, 12, 20, 9, 0, 0, tzinfo=timezone.utc),
    )
    db.add(case)
    db.flush()

    envs = [
        DemoEnvironment(
            case_id=case.id,
            env_code="ENV-SIM-PORTAL-01",
            name="Decoy Citizen Utility Portal (Simulated)",
            env_type="Web Decoy Sandbox",
            status="simulated_active",
            is_local_demo=True,
            description="Offline replay dataset simulating a synthetic utility-bill phishing lure.",
            last_event_at=datetime(2026, 12, 25, 14, 30, 0, tzinfo=timezone.utc),
        ),
        DemoEnvironment(
            case_id=case.id,
            env_code="ENV-SIM-PAY-02",
            name="Synthetic Payment Handle Sink (Simulated)",
            env_type="Payment Telemetry Replay",
            status="simulated_active",
            is_local_demo=True,
            description="Fictional VPA and merchant-callback trace generator for demo triage.",
            last_event_at=datetime(2026, 12, 25, 16, 15, 0, tzinfo=timezone.utc),
        ),
        DemoEnvironment(
            case_id=case.id,
            env_code="ENV-SIM-API-03",
            name="Mock OTP Relay Trap (Simulated)",
            env_type="API Honeytoken Replay",
            status="simulated_paused",
            is_local_demo=True,
            description="Static synthetic honeytoken API log archive for hackathon evaluation.",
            last_event_at=datetime(2026, 12, 24, 18, 45, 0, tzinfo=timezone.utc),
        ),
    ]
    db.add_all(envs)
    db.flush()

    events = [
        SampleEvent(
            case_id=case.id,
            environment_id=envs[0].id,
            event_code="EVT-1001",
            timestamp=datetime(2026, 12, 25, 10, 12, 0, tzinfo=timezone.utc),
            event_type="credential_lure",
            severity="high",
            source_indicator="198.51.100.42 (TEST-NET-2)",
            target_indicator="portal-lure.example",
            summary="Simulated POST submission to fictional utility-bill decoy form.",
            raw_payload_json=json.dumps({"ua": "DemoAgent/1.0", "uri": "/pay-bill-demo", "fictional": True}),
            is_fictional=True,
        ),
        SampleEvent(
            case_id=case.id,
            environment_id=envs[0].id,
            event_code="EVT-1002",
            timestamp=datetime(2026, 12, 25, 11, 5, 0, tzinfo=timezone.utc),
            event_type="payload_fetch",
            severity="medium",
            source_indicator="198.51.100.42 (TEST-NET-2)",
            target_indicator="cdn-assets.example/kit-sim.js",
            summary="Simulated script fetch referencing synthetic staging domain.",
            raw_payload_json=json.dumps({"method": "GET", "status": 200, "fictional": True}),
            is_fictional=True,
        ),
        SampleEvent(
            case_id=case.id,
            environment_id=envs[1].id,
            event_code="EVT-1003",
            timestamp=datetime(2026, 12, 25, 12, 20, 0, tzinfo=timezone.utc),
            event_type="vpa_probe",
            severity="high",
            source_indicator="203.0.113.19 (TEST-NET-3)",
            target_indicator="demo-collector@examplevpa",
            summary="Simulated payment collect probe targeting fictional VPA handle.",
            raw_payload_json=json.dumps({"amount_inr": 1, "note": "fictional-test", "fictional": True}),
            is_fictional=True,
        ),
        SampleEvent(
            case_id=case.id,
            environment_id=envs[1].id,
            event_code="EVT-1004",
            timestamp=datetime(2026, 12, 25, 13, 40, 0, tzinfo=timezone.utc),
            event_type="token_reuse",
            severity="high",
            source_indicator="DEV-TOKEN-991A (Synthetic)",
            target_indicator="demo-collector@examplevpa",
            summary="Same synthetic device fingerprint observed across two fictional VPA probes.",
            raw_payload_json=json.dumps({"token": "DEV-TOKEN-991A", "fictional": True}),
            is_fictional=True,
        ),
        SampleEvent(
            case_id=case.id,
            environment_id=envs[2].id,
            event_code="EVT-1005",
            timestamp=datetime(2026, 12, 24, 18, 45, 0, tzinfo=timezone.utc),
            event_type="dns_beacon",
            severity="low",
            source_indicator="192.0.2.77 (TEST-NET-1)",
            target_indicator="relay-beacon.example",
            summary="Simulated periodic lookup to fictional relay domain.",
            raw_payload_json=json.dumps({"qtype": "A", "domain": "relay-beacon.example", "fictional": True}),
            is_fictional=True,
        ),
        SampleEvent(
            case_id=case.id,
            environment_id=envs[0].id,
            event_code="EVT-1006",
            timestamp=datetime(2026, 12, 25, 14, 30, 0, tzinfo=timezone.utc),
            event_type="credential_lure",
            severity="medium",
            source_indicator="203.0.113.19 (TEST-NET-3)",
            target_indicator="portal-lure.example",
            summary="Simulated decoy form validation check from secondary TEST-NET IP.",
            raw_payload_json=json.dumps({"step": "otp-screen-mock", "fictional": True}),
            is_fictional=True,
        ),
        SampleEvent(
            case_id=case.id,
            environment_id=envs[1].id,
            event_code="EVT-1007",
            timestamp=datetime(2026, 12, 25, 16, 15, 0, tzinfo=timezone.utc),
            event_type="token_reuse",
            severity="medium",
            source_indicator="DEV-TOKEN-991A (Synthetic)",
            target_indicator="merchant-cb.example",
            summary="Simulated callback webhook carrying synthetic device header.",
            raw_payload_json=json.dumps({"header": "X-Demo-Dev: DEV-TOKEN-991A", "fictional": True}),
            is_fictional=True,
        ),
    ]
    db.add_all(events)
    db.flush()

    evidence = [
        EvidenceRecord(
            case_id=case.id,
            record_code="EVD-201",
            title="Simulated HTTP Access Log — Decoy Portal",
            category="Network Telemetry (Simulated)",
            source_type="ENV-SIM-PORTAL-01",
            observed_at=datetime(2026, 12, 25, 10, 12, 0, tzinfo=timezone.utc),
            observation_detail=(
                "Direct Observation (Fictional): IP 198.51.100.42 issued POST /pay-bill-demo "
                "to portal-lure.example with synthetic User-Agent DemoAgent/1.0."
            ),
            integrity_hash="sha256:fictional-evd-201-0000000000000001",
            is_fictional=True,
            is_verified=False,
        ),
        EvidenceRecord(
            case_id=case.id,
            record_code="EVD-202",
            title="Simulated Script Reference Artifact",
            category="Web Artifact (Simulated)",
            source_type="ENV-SIM-PORTAL-01",
            observed_at=datetime(2026, 12, 25, 11, 5, 0, tzinfo=timezone.utc),
            observation_detail=(
                "Direct Observation (Fictional): Decoy page HTML referenced "
                "cdn-assets.example/kit-sim.js containing a hardcoded callback URL."
            ),
            integrity_hash="sha256:fictional-evd-202-0000000000000002",
            is_fictional=True,
            is_verified=False,
        ),
        EvidenceRecord(
            case_id=case.id,
            record_code="EVD-203",
            title="Simulated VPA Collect Request Trace",
            category="Payment Trace (Simulated)",
            source_type="ENV-SIM-PAY-02",
            observed_at=datetime(2026, 12, 25, 12, 20, 0, tzinfo=timezone.utc),
            observation_detail=(
                "Direct Observation (Fictional): Synthetic VPA demo-collector@examplevpa "
                "appeared in a simulated Rs. 1 collect probe from 203.0.113.19."
            ),
            integrity_hash="sha256:fictional-evd-203-0000000000000003",
            is_fictional=True,
            is_verified=False,
        ),
        EvidenceRecord(
            case_id=case.id,
            record_code="EVD-204",
            title="Simulated Device Fingerprint Header Log",
            category="Telemetry Header (Simulated)",
            source_type="ENV-SIM-PAY-02",
            observed_at=datetime(2026, 12, 25, 13, 40, 0, tzinfo=timezone.utc),
            observation_detail=(
                "Direct Observation (Fictional): Synthetic token DEV-TOKEN-991A was logged "
                "on both EVT-1004 (VPA probe) and EVT-1007 (callback webhook)."
            ),
            integrity_hash="sha256:fictional-evd-204-0000000000000004",
            is_fictional=True,
            is_verified=False,
        ),
        EvidenceRecord(
            case_id=case.id,
            record_code="EVD-205",
            title="Simulated DNS Query Replay",
            category="DNS Telemetry (Simulated)",
            source_type="ENV-SIM-API-03",
            observed_at=datetime(2026, 12, 24, 18, 45, 0, tzinfo=timezone.utc),
            observation_detail=(
                "Direct Observation (Fictional): 192.0.2.77 queried relay-beacon.example "
                "on a 15-minute synthetic interval."
            ),
            integrity_hash="sha256:fictional-evd-205-0000000000000005",
            is_fictional=True,
            is_verified=False,
        ),
        EvidenceRecord(
            case_id=case.id,
            record_code="EVD-206",
            title="Simulated Callback Endpoint Banner",
            category="HTTP Metadata (Simulated)",
            source_type="ENV-SIM-PAY-02",
            observed_at=datetime(2026, 12, 25, 16, 15, 0, tzinfo=timezone.utc),
            observation_detail=(
                "Direct Observation (Fictional): merchant-cb.example returned a synthetic "
                "test header matching the same build tag as cdn-assets.example."
            ),
            integrity_hash="sha256:fictional-evd-206-0000000000000006",
            is_fictional=True,
            is_verified=False,
        ),
    ]
    db.add_all(evidence)
    db.flush()

    lead_disclaimer = (
        "Fictional & Unverified (Simulated): This suggested connection is a prewritten "
        "investigative hypothesis for demo triage and is NOT proof of identity."
    )

    leads = [
        Lead(
            case_id=case.id,
            lead_code="LEAD-001",
            title="Shared Lure Infrastructure & Staging Script",
            direct_observation=(
                "Fictional IP 198.51.100.42 accessed portal-lure.example (EVD-201) and "
                "fetched kit-sim.js from cdn-assets.example (EVD-202) within 53 minutes."
            ),
            hypothesis=(
                "Simulated Hypothesis: The decoy portal lure and cdn-assets.example staging "
                "host may belong to the same fictional campaign cluster."
            ),
            suggested_connection="198.51.100.42 -> cdn-assets.example (Simulated)",
            source_node_id="node-ip-198",
            source_node_label="198.51.100.42\n(TEST-NET-2)",
            source_node_type="ip_indicator",
            target_node_id="node-dom-cdn",
            target_node_label="cdn-assets.example\n(Staging)",
            target_node_type="domain",
            edge_label="fetched kit-sim.js",
            confidence_label="Simulated / Unverified (Medium)",
            status="pending",
            is_fictional=True,
            is_verified=False,
            disclaimer=lead_disclaimer,
        ),
        Lead(
            case_id=case.id,
            lead_code="LEAD-002",
            title="Staging Script to Callback Webhook Overlap",
            direct_observation=(
                "cdn-assets.example (EVD-202) and merchant-cb.example (EVD-206) share an "
                "identical synthetic build tag in simulated HTTP metadata."
            ),
            hypothesis=(
                "Simulated Hypothesis: The fictional kit script may be configured to report "
                "captured decoy tokens to merchant-cb.example."
            ),
            suggested_connection="cdn-assets.example -> merchant-cb.example (Simulated)",
            source_node_id="node-dom-cdn",
            source_node_label="cdn-assets.example\n(Staging)",
            source_node_type="domain",
            target_node_id="node-dom-cb",
            target_node_label="merchant-cb.example\n(Callback)",
            target_node_type="domain",
            edge_label="shared build tag",
            confidence_label="Simulated / Unverified (High)",
            status="pending",
            is_fictional=True,
            is_verified=False,
            disclaimer=lead_disclaimer,
        ),
        Lead(
            case_id=case.id,
            lead_code="LEAD-003",
            title="Synthetic Device Token Reuse Across VPA & Callback",
            direct_observation=(
                "Synthetic token DEV-TOKEN-991A appeared in both a VPA collect probe "
                "(EVD-203, EVD-204) and a callback webhook request (EVD-204, EVD-206)."
            ),
            hypothesis=(
                "Simulated Hypothesis: A single simulated test device or emulator profile "
                "may have interacted with both demo-collector@examplevpa and merchant-cb.example."
            ),
            suggested_connection="DEV-TOKEN-991A -> demo-collector@examplevpa (Simulated)",
            source_node_id="node-dev-991a",
            source_node_label="DEV-TOKEN-991A\n(Device Token)",
            source_node_type="device_token",
            target_node_id="node-vpa-demo",
            target_node_label="demo-collector@examplevpa\n(Synthetic VPA)",
            target_node_type="vpa_handle",
            edge_label="token reuse",
            confidence_label="Simulated / Unverified (High)",
            status="pending",
            is_fictional=True,
            is_verified=False,
            disclaimer=lead_disclaimer,
        ),
        Lead(
            case_id=case.id,
            lead_code="LEAD-004",
            title="Callback Webhook Linked to Synthetic Device Token",
            direct_observation=(
                "Simulated header X-Demo-Dev: DEV-TOKEN-991A was recorded on "
                "merchant-cb.example during EVT-1007 (EVD-204, EVD-206)."
            ),
            hypothesis=(
                "Simulated Hypothesis: Callback telemetry suggests DEV-TOKEN-991A may be "
                "associated with testing the fictional callback endpoint."
            ),
            suggested_connection="merchant-cb.example -> DEV-TOKEN-991A (Simulated)",
            source_node_id="node-dom-cb",
            source_node_label="merchant-cb.example\n(Callback)",
            source_node_type="domain",
            target_node_id="node-dev-991a",
            target_node_label="DEV-TOKEN-991A\n(Device Token)",
            target_node_type="device_token",
            edge_label="logged dev header",
            confidence_label="Simulated / Unverified (Medium)",
            status="pending",
            is_fictional=True,
            is_verified=False,
            disclaimer=lead_disclaimer,
        ),
        Lead(
            case_id=case.id,
            lead_code="LEAD-005",
            title="Low-Confidence Relay Beacon Coincidence",
            direct_observation=(
                "Fictional IP 192.0.2.77 queried relay-beacon.example on a 15-minute "
                "interval (EVD-205), while 203.0.113.19 probed demo-collector@examplevpa (EVD-203)."
            ),
            hypothesis=(
                "Simulated Hypothesis: Weak temporal proximity between relay-beacon.example "
                "and VPA probing; could be unrelated background noise."
            ),
            suggested_connection="relay-beacon.example -> demo-collector@examplevpa (Simulated)",
            source_node_id="node-dom-relay",
            source_node_label="relay-beacon.example\n(Beacon)",
            source_node_type="domain",
            target_node_id="node-vpa-demo",
            target_node_label="demo-collector@examplevpa\n(Synthetic VPA)",
            target_node_type="vpa_handle",
            edge_label="temporal overlap",
            confidence_label="Simulated / Unverified (Low)",
            status="pending",
            is_fictional=True,
            is_verified=False,
            disclaimer=lead_disclaimer,
        ),
    ]
    db.add_all(leads)
    db.flush()

    lead_evidence_links = [
        LeadEvidence(lead_id=leads[0].id, evidence_id=evidence[0].id, relevance_note="Shows 198.51.100.42 hitting decoy portal."),
        LeadEvidence(lead_id=leads[0].id, evidence_id=evidence[1].id, relevance_note="Shows subsequent fetch of kit-sim.js."),
        LeadEvidence(lead_id=leads[1].id, evidence_id=evidence[1].id, relevance_note="Contains synthetic build tag in script."),
        LeadEvidence(lead_id=leads[1].id, evidence_id=evidence[5].id, relevance_note="Callback banner matches synthetic build tag."),
        LeadEvidence(lead_id=leads[2].id, evidence_id=evidence[2].id, relevance_note="VPA collect probe targeting demo-collector@examplevpa."),
        LeadEvidence(lead_id=leads[2].id, evidence_id=evidence[3].id, relevance_note="Links DEV-TOKEN-991A to VPA probe."),
        LeadEvidence(lead_id=leads[3].id, evidence_id=evidence[3].id, relevance_note="Device token observed in callback header."),
        LeadEvidence(lead_id=leads[3].id, evidence_id=evidence[5].id, relevance_note="Callback endpoint metadata."),
        LeadEvidence(lead_id=leads[4].id, evidence_id=evidence[4].id, relevance_note="Periodic DNS beacon to relay-beacon.example."),
        LeadEvidence(lead_id=leads[4].id, evidence_id=evidence[2].id, relevance_note="VPA probe occurring in same 24h window."),
    ]
    db.add_all(lead_evidence_links)
    db.commit()
    db.refresh(case)
    return case
