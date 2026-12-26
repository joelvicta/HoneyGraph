import os
from pathlib import Path
import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def isolated_db_url(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_honeygraph.db"
    db_url = f"sqlite:///{db_file.as_posix()}"
    monkeypatch.setenv("HONEYGRAPH_DB_URL", db_url)
    return db_url


def _create_fresh_client(db_url: str):
    import importlib
    from app import database, models, main

    importlib.reload(database)
    importlib.reload(models)
    importlib.reload(main)
    return TestClient(main.app)


def test_seed_and_dashboard_routes(isolated_db_url: str):
    with _create_fresh_client(isolated_db_url) as client:
        dash = client.get("/api/dashboard")
        assert dash.status_code == 200
        body = dash.json()
        assert body["analysis_mode"] == "Simulated"
        assert "FICTIONAL" in body["simulation_notice"]
        assert body["case"]["case_code"] == "TNPH-2026-DEMO-01"
        assert body["lead_counts"]["total"] == 5
        assert body["lead_counts"]["pending"] == 5
        assert body["environment_count"] == 3
        assert body["event_count"] == 7
        assert body["evidence_count"] == 6

        envs = client.get("/api/environments")
        assert envs.status_code == 200
        assert len(envs.json()) == 3
        assert all(e["is_local_demo"] is True for e in envs.json())

        evd = client.get("/api/evidence")
        assert evd.status_code == 200
        assert len(evd.json()) == 6
        assert all(r["is_fictional"] is True and r["is_verified"] is False for r in evd.json())


def test_event_search_and_filtering(isolated_db_url: str):
    with _create_fresh_client(isolated_db_url) as client:
        all_events = client.get("/api/events").json()
        assert len(all_events) == 7

        high_events = client.get("/api/events?severity=high").json()
        assert len(high_events) == 3
        assert all(e["severity"] == "high" for e in high_events)

        search_res = client.get("/api/events?q=DEV-TOKEN-991A").json()
        assert len(search_res) == 2

        type_res = client.get("/api/events?event_type=dns_beacon").json()
        assert len(type_res) == 1
        assert type_res[0]["event_code"] == "EVT-1005"

        bad_sev = client.get("/api/events?severity=critical")
        assert bad_sev.status_code == 422
        assert "Invalid severity" in bad_sev.json()["detail"]


def test_graph_edges_include_supporting_records(isolated_db_url: str):
    with _create_fresh_client(isolated_db_url) as client:
        res = client.get("/api/graph")
        assert res.status_code == 200
        graph = res.json()
        assert len(graph["nodes"]) >= 5
        assert len(graph["edges"]) == 5
        first_edge = graph["edges"][0]["data"]
        assert first_edge["is_fictional"] is True
        assert first_edge["is_verified"] is False
        assert len(first_edge["supporting_evidence"]) >= 1
        assert "direct_observation" in first_edge
        assert "hypothesis" in first_edge


def test_review_validation_persistence_and_report(isolated_db_url: str):
    with _create_fresh_client(isolated_db_url) as client:
        leads = client.get("/api/leads").json()
        target_lead = leads[0]

        # Validation: blank rationale
        bad = client.post(
            f"/api/leads/{target_lead['id']}/review",
            json={"decision": "dismiss", "reviewer_name": "Inspector Demo", "rationale": "   "},
        )
        assert bad.status_code == 422
        assert "Request validation failed" in bad.json()["detail"]

        # Valid dismiss
        ok = client.post(
            f"/api/leads/{target_lead['id']}/review",
            json={
                "decision": "dismiss",
                "reviewer_name": "Inspector Demo",
                "rationale": "Coincidental simulated indicator; dismissing for demo.",
            },
        )
        assert ok.status_code == 200
        assert ok.json()["lead"]["status"] == "dismissed"

        # Dashboard counts updated
        dash = client.get("/api/dashboard").json()
        assert dash["lead_counts"]["dismissed"] == 1
        assert dash["lead_counts"]["pending"] == 4

    # Simulate backend restart by reloading modules against the same SQLite file
    with _create_fresh_client(isolated_db_url) as restarted_client:
        dash_after = restarted_client.get("/api/dashboard").json()
        assert dash_after["lead_counts"]["dismissed"] == 1
        assert dash_after["lead_counts"]["pending"] == 4

        case_id = dash_after["case"]["id"]
        report = restarted_client.get(f"/api/cases/{case_id}/report")
        assert report.status_code == 200
        rep_json = report.json()
        assert rep_json["lead_counts"]["dismissed"] == 1
        assert len(rep_json["review_decisions"]) == 1
        assert rep_json["review_decisions"][0]["decision"] == "dismiss"
        assert rep_json["review_decisions"][0]["reviewer_name"] == "Inspector Demo"


def test_demo_reset_local_only(isolated_db_url: str):
    with _create_fresh_client(isolated_db_url) as client:
        leads = client.get("/api/leads").json()
        client.post(
            f"/api/leads/{leads[0]['id']}/review",
            json={
                "decision": "confirm",
                "reviewer_name": "Analyst",
                "rationale": "Confirmed for follow-up.",
            },
        )
        assert client.get("/api/dashboard").json()["lead_counts"]["confirmed"] == 1

        # Blocked when forwarded header suggests non-local proxy
        blocked = client.post("/api/demo/reset", headers={"x-forwarded-for": "203.0.113.5"})
        assert blocked.status_code == 403

        # Allowed locally
        reset = client.post("/api/demo/reset")
        assert reset.status_code == 200
        assert reset.json()["lead_counts"]["pending"] == 5
        assert reset.json()["lead_counts"]["confirmed"] == 0
