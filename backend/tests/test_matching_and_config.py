import logging
from types import SimpleNamespace

import httpx
import numpy as np
import pytest
from openai import APIConnectionError, AuthenticationError, OpenAIError, RateLimitError

from app.config import (
    BACKEND_DIR,
    DEFAULT_OPENAI_EMBEDDING_MODEL,
    DEFAULT_OPENAI_MODEL,
    get_cors_origins,
    get_database_url,
    get_openai_embedding_model,
    get_openai_model,
)
from app.schemas import CandidateForMatching, TeamGenerationResponse, TeamMemberAssignment, TeamOption
from app.services.ai_errors import (
    AUTH_ERROR_MESSAGE,
    BILLING_ERROR_MESSAGE,
    CONNECTION_ERROR_MESSAGE,
    RATE_LIMIT_ERROR_MESSAGE,
    map_openai_error,
)
from app.services.matching import (
    _cosine_similarity,
    generate_team_options,
    rank_candidates_by_embedding,
)


def _make_candidate(cid: str, name: str, role: str) -> CandidateForMatching:
    return CandidateForMatching(
        id=cid,
        full_name=name,
        possible_roles=[role],
        core_technologies=["Python"],
        knowledge_areas=["Software Engineering"],
        seniority_level="Senior",
    )


def test_cosine_similarity():
    assert _cosine_similarity(np.array([1.0, 0.0]), np.array([1.0, 0.0])) == pytest.approx(1.0)
    assert _cosine_similarity(np.array([1.0, 0.0]), np.array([0.0, 1.0])) == pytest.approx(0.0)
    assert _cosine_similarity(np.array([1.0, 0.0]), np.array([-1.0, 0.0])) == pytest.approx(-1.0)
    assert _cosine_similarity(np.array([3.0, 4.0]), np.array([6.0, 8.0])) == pytest.approx(1.0)


def test_rank_candidates_by_embedding_within_limit_skips_openai(monkeypatch):
    candidates = [_make_candidate("c1", "Alice", "Frontend"), _make_candidate("c2", "Bob", "Backend")]

    def fail_if_called():
        raise AssertionError("OpenAI client should not be instantiated when len(candidates) <= top_n")

    monkeypatch.setattr("app.services.matching.OpenAI", fail_if_called)

    ranked = rank_candidates_by_embedding("Build web app", candidates, top_n=5)
    assert ranked == candidates


def test_rank_candidates_by_embedding_orders_by_similarity(monkeypatch):
    candidates = [
        _make_candidate("c1", "Low Match", "QA"),
        _make_candidate("c2", "Best Match", "ML Engineer"),
        _make_candidate("c3", "Opposite Match", "Sales"),
        _make_candidate("c4", "Second Match", "Data Engineer"),
    ]

    recorded_models: list[str] = []

    class FakeEmbeddings:
        def create(self, *, input: list[str], model: str):
            recorded_models.append(model)
            if len(input) == 1:
                vectors = [[1.0, 0.0]]
            else:
                vectors = [
                    [0.1, 0.9],   # c1: low
                    [0.98, 0.02], # c2: highest
                    [-1.0, 0.0],  # c3: opposite
                    [0.7, 0.7],   # c4: second
                ]
            return SimpleNamespace(data=[SimpleNamespace(embedding=v) for v in vectors])

    class FakeOpenAI:
        def __init__(self):
            self.embeddings = FakeEmbeddings()

    monkeypatch.setenv("OPENAI_EMBEDDING_MODEL", "custom-embed-model")
    monkeypatch.setattr("app.services.matching.OpenAI", FakeOpenAI)

    ranked = rank_candidates_by_embedding("Machine learning pipeline", candidates, top_n=2)
    assert [c.id for c in ranked] == ["c2", "c4"]
    assert recorded_models == ["custom-embed-model", "custom-embed-model"]


def test_generate_team_options_rejects_hallucinated_member_id(monkeypatch):
    candidates = [
        _make_candidate("c1", "Alice", "Frontend"),
        _make_candidate("c2", "Bob", "Backend"),
    ]
    bad_response = TeamGenerationResponse(
        project_description="Web app",
        team_size=2,
        focus="balanced",
        options=[
            TeamOption(
                option_name="Lean & Efficient",
                selected_members=[
                    TeamMemberAssignment(user_id="c1", assigned_role="Frontend"),
                    TeamMemberAssignment(user_id="hallucinated-id", assigned_role="Backend"),
                ],
                synergy_explanation="Great fit.",
                skill_gap="None.",
                cost_tier="Lean",
                estimated_cost_index="$",
            )
        ],
    )

    class FakeResponses:
        def parse(self, **_kwargs):
            return SimpleNamespace(output_parsed=bad_response)

    class FakeOpenAI:
        def __init__(self):
            self.responses = FakeResponses()

    monkeypatch.setattr("app.services.matching.OpenAI", FakeOpenAI)

    with pytest.raises(ValueError, match="hallucinated-id"):
        generate_team_options("Web app", 2, "balanced", candidates)


def test_config_defaults_and_overrides(monkeypatch, tmp_path):
    monkeypatch.delenv("OPENAI_MODEL", raising=False)
    monkeypatch.delenv("OPENAI_EMBEDDING_MODEL", raising=False)
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("CORS_ORIGINS", raising=False)
    monkeypatch.chdir(tmp_path)

    assert get_openai_model() == DEFAULT_OPENAI_MODEL == "gpt-4.1-mini"
    assert get_openai_embedding_model() == DEFAULT_OPENAI_EMBEDDING_MODEL == "text-embedding-3-small"
    assert get_database_url() == f"sqlite:///{(BACKEND_DIR / 'synergyx.db').as_posix()}"
    assert get_cors_origins() == ["http://localhost:5173", "http://localhost:3000"]

    monkeypatch.setenv("OPENAI_MODEL", "gpt-4.1")
    monkeypatch.setenv("CORS_ORIGINS", "https://app.example.com, http://localhost:4173 ")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///custom.db")

    assert get_openai_model() == "gpt-4.1"
    assert get_cors_origins() == ["https://app.example.com", "http://localhost:4173"]
    assert get_database_url() == "sqlite:///custom.db"


def test_ai_error_mapper_logs_and_maps_all_cases(caplog):
    req = httpx.Request("POST", "https://api.openai.com/v1/responses")

    with caplog.at_level(logging.ERROR):
        auth_exc = AuthenticationError(
            "raw auth failure",
            response=httpx.Response(401, json={"error": {"message": "raw auth failure"}}, request=req),
            body={"error": {"message": "raw auth failure"}},
        )
        assert map_openai_error(auth_exc, "CV parsing") == (401, AUTH_ERROR_MESSAGE)

        missing_key_exc = OpenAIError("The api_key client option must be set")
        assert map_openai_error(missing_key_exc, "CV parsing") == (401, AUTH_ERROR_MESSAGE)

        billing_exc = RateLimitError(
            "Billing inactive",
            response=httpx.Response(429, json={"error": {"code": "billing_not_active"}}, request=req),
            body={"error": {"code": "billing_not_active"}},
        )
        assert map_openai_error(billing_exc, "Team generation") == (402, BILLING_ERROR_MESSAGE)

        rate_exc = RateLimitError(
            "Too many requests",
            response=httpx.Response(429, json={"error": {"code": "rate_limit_exceeded"}}, request=req),
            body={"error": {"code": "rate_limit_exceeded"}},
        )
        assert map_openai_error(rate_exc, "Team generation") == (429, RATE_LIMIT_ERROR_MESSAGE)

        conn_exc = APIConnectionError(request=req)
        assert map_openai_error(conn_exc, "Team generation") == (503, CONNECTION_ERROR_MESSAGE)

        generic_status, generic_msg = map_openai_error(RuntimeError("internal secret traceback"), "CV parsing")
        assert generic_status == 502
        assert "internal secret traceback" not in generic_msg

    assert "raw auth failure" in caplog.text
    assert "Billing inactive" in caplog.text
