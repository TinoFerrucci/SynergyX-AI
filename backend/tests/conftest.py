import json
from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine

import app.database as database_module
from app.database import get_session
from app.main import app
from app.models import UserProfile


@pytest.fixture
def test_engine(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_synergyx.db"
    engine = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        echo=False,
        connect_args={"check_same_thread": False},
    )
    monkeypatch.setattr(database_module, "engine", engine)
    SQLModel.metadata.create_all(engine)
    try:
        yield engine
    finally:
        engine.dispose()


@pytest.fixture
def session(test_engine) -> Generator[Session, None, None]:
    with Session(test_engine) as db_session:
        yield db_session


@pytest.fixture
def client(test_engine) -> Generator[TestClient, None, None]:
    def override_get_session():
        with Session(test_engine) as db_session:
            yield db_session

    app.dependency_overrides[get_session] = override_get_session
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()


def insert_profile(
    session: Session,
    *,
    full_name: str = "Ada Lovelace",
    possible_roles: list[str] | None = None,
    core_technologies: list[str] | None = None,
    knowledge_areas: list[str] | None = None,
    seniority_level: str = "Senior",
    raw_cv_text: str = "Sample CV text",
) -> UserProfile:
    profile = UserProfile(
        full_name=full_name,
        possible_roles=json.dumps(possible_roles or ["Backend Engineer"]),
        core_technologies=json.dumps(core_technologies or ["Python", "FastAPI"]),
        knowledge_areas=json.dumps(knowledge_areas or ["Distributed Systems"]),
        seniority_level=seniority_level,
        raw_cv_text=raw_cv_text,
    )
    session.add(profile)
    session.commit()
    session.refresh(profile)
    return profile
