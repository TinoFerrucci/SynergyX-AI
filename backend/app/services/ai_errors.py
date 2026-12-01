import logging

from fastapi import HTTPException
from openai import APIConnectionError, AuthenticationError, OpenAIError, RateLimitError

logger = logging.getLogger(__name__)

BILLING_ERROR_CODES = {"billing_not_active", "insufficient_quota"}

AUTH_ERROR_MESSAGE = "Invalid or missing OpenAI API key. Set OPENAI_API_KEY in backend/.env."
BILLING_ERROR_MESSAGE = (
    "Your OpenAI account has no active billing or remaining quota. "
    "Check https://platform.openai.com/account/billing."
)
RATE_LIMIT_ERROR_MESSAGE = "OpenAI rate limit exceeded. Please wait a moment and try again."
CONNECTION_ERROR_MESSAGE = "Could not connect to OpenAI. Check your network connection and try again."


def _extract_error_codes(exc: Exception) -> set[str]:
    codes: set[str] = set()
    for attr in ("code", "type"):
        value = getattr(exc, attr, None)
        if isinstance(value, str) and value:
            codes.add(value.lower())

    body = getattr(exc, "body", None)
    if isinstance(body, dict):
        nested = body.get("error") if isinstance(body.get("error"), dict) else body
        for key in ("code", "type"):
            value = nested.get(key)
            if isinstance(value, str) and value:
                codes.add(value.lower())

    return codes


def map_openai_error(exc: Exception, context: str = "AI request") -> tuple[int, str]:
    """Log the raw error and map OpenAI exceptions to (status_code, readable_message)."""
    logger.error("%s failed: %s", context, exc, exc_info=exc)

    codes = _extract_error_codes(exc)
    raw_message = str(exc).lower()

    if (codes & BILLING_ERROR_CODES) or any(code in raw_message for code in BILLING_ERROR_CODES):
        return 402, BILLING_ERROR_MESSAGE

    if isinstance(exc, AuthenticationError) or (
        isinstance(exc, OpenAIError) and ("api_key" in raw_message or "openai_api_key" in raw_message)
    ):
        return 401, AUTH_ERROR_MESSAGE

    if isinstance(exc, RateLimitError):
        return 429, RATE_LIMIT_ERROR_MESSAGE

    if isinstance(exc, APIConnectionError):
        return 503, CONNECTION_ERROR_MESSAGE

    return 502, f"{context} failed due to an unexpected AI service error. Please try again."


def openai_error_to_http_exception(exc: Exception, context: str = "AI request") -> HTTPException:
    status_code, detail = map_openai_error(exc, context=context)
    return HTTPException(status_code=status_code, detail=detail)
