import httpx
from fastapi.testclient import TestClient
from openai import APIConnectionError, AuthenticationError, RateLimitError
from sqlmodel import Session

from app.schemas import ParsedCV, TeamGenerationResponse, TeamMemberAssignment, TeamOption
from app.services.ai_errors import (
    AUTH_ERROR_MESSAGE,
    BILLING_ERROR_MESSAGE,
    CONNECTION_ERROR_MESSAGE,
    RATE_LIMIT_ERROR_MESSAGE,
)
from tests.conftest import insert_profile


def _make_httpx_response(status_code: int, payload: dict) -> httpx.Response:
    request = httpx.Request("POST", "https://api.openai.com/v1/responses")
    return httpx.Response(status_code=status_code, json=payload, request=request)


def _sample_team_response(member_ids: list[str], focus: str = "balanced") -> TeamGenerationResponse:
    options = [
        TeamOption(
            option_name=name,
            selected_members=[
                TeamMemberAssignment(user_id=uid, assigned_role=f"Role {idx + 1}")
                for idx, uid in enumerate(member_ids)
            ],
            synergy_explanation="Strong complementary skill set.",
            skill_gap="Limited mobile experience.",
            cost_tier=tier,
            estimated_cost_index=index,
        )
        for name, tier, index in [
            ("Lean & Efficient", "Lean", "$"),
            ("Balanced & Solid", "Moderate", "$$"),
            ("All-Star Premium", "Premium", "$$$"),
        ]
    ]
    return TeamGenerationResponse(
        project_description="Build a SaaS analytics dashboard",
        team_size=len(member_ids),
        focus=focus,
        options=options,
    )


def test_health(client: TestClient):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "SynergyX-AI"}


def test_profiles_crud(client: TestClient, session: Session):
    created = insert_profile(
        session,
        full_name="Grace Hopper",
        possible_roles=["Systems Architect"],
        core_technologies=["COBOL", "Python"],
        knowledge_areas=["Compilers"],
        seniority_level="Principal",
    )

    list_resp = client.get("/api/profiles/")
    assert list_resp.status_code == 200
    profiles = list_resp.json()
    assert len(profiles) == 1
    assert profiles[0]["id"] == created.id
    assert profiles[0]["full_name"] == "Grace Hopper"
    assert profiles[0]["core_technologies"] == ["COBOL", "Python"]

    get_resp = client.get(f"/api/profiles/{created.id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["seniority_level"] == "Principal"

    update_resp = client.put(
        f"/api/profiles/{created.id}",
        json={
            "full_name": "Rear Admiral Grace Hopper",
            "core_technologies": ["Python", "Rust"],
            "seniority_level": "Staff",
        },
    )
    assert update_resp.status_code == 200
    updated = update_resp.json()
    assert updated["full_name"] == "Rear Admiral Grace Hopper"
    assert updated["core_technologies"] == ["Python", "Rust"]
    assert updated["seniority_level"] == "Staff"
    assert updated["possible_roles"] == ["Systems Architect"]

    delete_resp = client.delete(f"/api/profiles/{created.id}")
    assert delete_resp.status_code == 200
    assert delete_resp.json() == {"detail": "Profile deleted"}

    assert client.get(f"/api/profiles/{created.id}").status_code == 404
    assert client.put(f"/api/profiles/{created.id}", json={"full_name": "Missing"}).status_code == 404
    assert client.delete(f"/api/profiles/{created.id}").status_code == 404


def test_projects_crud(client: TestClient):
    create_resp = client.post(
        "/api/projects/",
        json={"description": "AI recruiting assistant", "desired_team_size": 4},
    )
    assert create_resp.status_code == 200
    project = create_resp.json()
    assert project["description"] == "AI recruiting assistant"
    assert project["desired_team_size"] == 4
    project_id = project["id"]

    list_resp = client.get("/api/projects/")
    assert list_resp.status_code == 200
    assert len(list_resp.json()) == 1
    assert list_resp.json()[0]["id"] == project_id

    get_resp = client.get(f"/api/projects/{project_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == project_id

    delete_resp = client.delete(f"/api/projects/{project_id}")
    assert delete_resp.status_code == 200
    assert delete_resp.json() == {"detail": "Project deleted"}

    assert client.get(f"/api/projects/{project_id}").status_code == 404
    assert client.delete(f"/api/projects/{project_id}").status_code == 404


def test_upload_cv_txt_success(client: TestClient, monkeypatch):
    parsed = ParsedCV(
        full_name="Ana Martinez",
        possible_roles=["Frontend Developer"],
        core_technologies=["TypeScript", "React"],
        knowledge_areas=["UI Architecture"],
        seniority_level="Senior",
    )
    monkeypatch.setattr("app.routers.talent.parse_cv_with_ai", lambda raw_text: parsed)

    cv_content = "Ana Martinez\nSenior Frontend Developer\nReact, TypeScript"
    response = client.post(
        "/api/upload-cv/",
        files={"file": ("ana_cv.txt", cv_content.encode("utf-8"), "text/plain")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["full_name"] == "Ana Martinez"
    assert data["possible_roles"] == ["Frontend Developer"]
    assert data["core_technologies"] == ["TypeScript", "React"]
    assert data["raw_cv_text"] == cv_content

    fetched = client.get(f"/api/profiles/{data['id']}")
    assert fetched.status_code == 200
    assert fetched.json()["full_name"] == "Ana Martinez"


def test_upload_cv_unsupported_extension(client: TestClient):
    response = client.post(
        "/api/upload-cv/",
        files={"file": ("resume.docx", b"fake docx bytes", "application/octet-stream")},
    )
    assert response.status_code == 400
    assert "Unsupported file format" in response.json()["detail"]


def test_upload_cv_empty_text(client: TestClient):
    response = client.post(
        "/api/upload-cv/",
        files={"file": ("empty.txt", b"   \n\t  ", "text/plain")},
    )
    assert response.status_code == 422
    assert "no extractable text" in response.json()["detail"]


def test_upload_cv_openai_auth_error(client: TestClient, monkeypatch):
    def raise_auth(_raw_text: str):
        body = {"error": {"message": "Incorrect API key: sk-secret-raw", "type": "invalid_request_error"}}
        raise AuthenticationError(
            "Incorrect API key: sk-secret-raw",
            response=_make_httpx_response(401, body),
            body=body,
        )

    monkeypatch.setattr("app.routers.talent.parse_cv_with_ai", raise_auth)

    response = client.post(
        "/api/upload-cv/",
        files={"file": ("cv.txt", b"Jane Doe - Engineer", "text/plain")},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == AUTH_ERROR_MESSAGE
    assert "sk-secret-raw" not in response.json()["detail"]


def test_generate_options_not_enough_profiles(client: TestClient, session: Session):
    insert_profile(session, full_name="Solo Dev")

    response = client.post(
        "/api/teams/generate-options",
        json={
            "project_description": "Build an analytics platform",
            "team_size": 3,
            "focus": "balanced",
        },
    )
    assert response.status_code == 400
    assert "Not enough profiles" in response.json()["detail"]


def test_generate_options_invalid_focus(client: TestClient):
    response = client.post(
        "/api/teams/generate-options",
        json={
            "project_description": "Build an analytics platform",
            "team_size": 2,
            "focus": "chaotic",
        },
    )
    assert response.status_code == 422


def test_generate_options_success(client: TestClient, session: Session, monkeypatch):
    p1 = insert_profile(session, full_name="Alice Dev")
    p2 = insert_profile(session, full_name="Bob Ops")
    p3 = insert_profile(session, full_name="Carol ML")

    mock_result = _sample_team_response([p1.id, p2.id], focus="speed")
    monkeypatch.setattr("app.routers.teams.generate_team_options", lambda **_kwargs: mock_result)

    response = client.post(
        "/api/teams/generate-options",
        json={
            "project_description": "Build a SaaS analytics dashboard",
            "team_size": 2,
            "focus": "speed",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["focus"] == "speed"
    assert len(body["options"]) == 3
    assert {m["user_id"] for m in body["options"][0]["selected_members"]} == {p1.id, p2.id}
    assert p3.id != p1.id


def test_generate_options_rejects_unknown_member_id(client: TestClient, session: Session, monkeypatch):
    p1 = insert_profile(session, full_name="Alice Dev")
    insert_profile(session, full_name="Bob Ops")

    bad_result = _sample_team_response([p1.id, "nonexistent-member-id"])
    monkeypatch.setattr("app.routers.teams.generate_team_options", lambda **_kwargs: bad_result)

    response = client.post(
        "/api/teams/generate-options",
        json={
            "project_description": "Build a SaaS analytics dashboard",
            "team_size": 2,
            "focus": "quality",
        },
    )
    assert response.status_code == 502
    assert "unknown candidate" in response.json()["detail"].lower()
    assert "nonexistent-member-id" in response.json()["detail"]


def test_generate_options_openai_billing_error(client: TestClient, session: Session, monkeypatch):
    insert_profile(session, full_name="Alice Dev")
    insert_profile(session, full_name="Bob Ops")

    def raise_billing(**_kwargs):
        body = {
            "error": {
                "message": "You exceeded your current quota, raw details here",
                "type": "insufficient_quota",
                "code": "insufficient_quota",
            }
        }
        raise RateLimitError(
            "You exceeded your current quota, raw details here",
            response=_make_httpx_response(429, body),
            body=body,
        )

    monkeypatch.setattr("app.routers.teams.generate_team_options", raise_billing)

    response = client.post(
        "/api/teams/generate-options",
        json={
            "project_description": "Build a SaaS analytics dashboard",
            "team_size": 2,
            "focus": "cost-effective",
        },
    )
    assert response.status_code == 402
    assert response.json()["detail"] == BILLING_ERROR_MESSAGE
    assert "raw details here" not in response.json()["detail"]


def test_generate_options_openai_rate_limit_and_connection_errors(client: TestClient, session: Session, monkeypatch):
    insert_profile(session, full_name="Alice Dev")
    insert_profile(session, full_name="Bob Ops")

    def raise_rate_limit(**_kwargs):
        body = {"error": {"message": "Rate limit reached", "type": "requests", "code": "rate_limit_exceeded"}}
        raise RateLimitError(
            "Rate limit reached",
            response=_make_httpx_response(429, body),
            body=body,
        )

    monkeypatch.setattr("app.routers.teams.generate_team_options", raise_rate_limit)
    resp_429 = client.post(
        "/api/teams/generate-options",
        json={"project_description": "Project", "team_size": 2, "focus": "innovation"},
    )
    assert resp_429.status_code == 429
    assert resp_429.json()["detail"] == RATE_LIMIT_ERROR_MESSAGE

    def raise_connection(**_kwargs):
        raise APIConnectionError(request=httpx.Request("POST", "https://api.openai.com/v1/responses"))

    monkeypatch.setattr("app.routers.teams.generate_team_options", raise_connection)
    resp_503 = client.post(
        "/api/teams/generate-options",
        json={"project_description": "Project", "team_size": 2, "focus": "balanced"},
    )
    assert resp_503.status_code == 503
    assert resp_503.json()["detail"] == CONNECTION_ERROR_MESSAGE
