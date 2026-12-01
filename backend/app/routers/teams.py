import json
import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from app.database import get_session
from app.models import UserProfile
from app.schemas import (
    CandidateForMatching,
    TeamGenerationRequest,
    TeamGenerationResponse,
)
from app.services.ai_errors import openai_error_to_http_exception
from app.services.matching import generate_team_options, validate_team_options

logger = logging.getLogger(__name__)
router = APIRouter()
SessionDep = Annotated[Session, Depends(get_session)]


@router.post("/generate-options", response_model=TeamGenerationResponse)
def generate_options(
    request: TeamGenerationRequest,
    session: SessionDep,
):
    statement = select(UserProfile)
    all_profiles = session.exec(statement).all()

    if len(all_profiles) < request.team_size:
        raise HTTPException(
            status_code=400,
            detail=f"Not enough profiles. Need {request.team_size}, but only {len(all_profiles)} available. Upload more CVs first.",
        )

    candidates = []
    for p in all_profiles:
        candidates.append(
            CandidateForMatching(
                id=p.id,
                full_name=p.full_name,
                possible_roles=json.loads(p.possible_roles),
                core_technologies=json.loads(p.core_technologies),
                knowledge_areas=json.loads(p.knowledge_areas),
                seniority_level=p.seniority_level,
            )
        )

    candidate_ids = {c.id for c in candidates}
    try:
        result = generate_team_options(
            project_description=request.project_description,
            team_size=request.team_size,
            focus=request.focus,
            candidates=candidates,
        )
        validate_team_options(result, candidate_ids)
    except ValueError as e:
        logger.warning("Invalid team generation output: %s", e)
        raise HTTPException(status_code=502, detail=str(e)) from e
    except Exception as e:
        raise openai_error_to_http_exception(e, context="Team generation") from e

    return result
