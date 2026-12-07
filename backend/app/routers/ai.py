from fastapi import APIRouter, Depends, HTTPException, Request

from .. import ai
from ..deps import check_limit, get_ai_limiter, get_generator
from ..ratelimit import RateLimiter
from ..schemas import CheckIn, QuestionsIn, TeachersIn, TopicsIn

router = APIRouter(prefix="/ai", tags=["ai"])


def _run(fn):
    try:
        return fn()
    except ai.NotConfigured as exc:
        raise HTTPException(503, str(exc))
    except ai.AIError as exc:
        raise HTTPException(502, str(exc))
    except Exception:
        raise HTTPException(502, "The AI service is not available right now. Please try again.")


@router.post("/teachers")
def teachers(body: TeachersIn, request: Request, gen: ai.Generator = Depends(get_generator), limiter: RateLimiter = Depends(get_ai_limiter)):
    check_limit(request, limiter)
    return {"suggestions": _run(lambda: ai.suggest_teachers(gen, body.subject, body.level))}


@router.post("/questions")
def questions(body: QuestionsIn, request: Request, gen: ai.Generator = Depends(get_generator), limiter: RateLimiter = Depends(get_ai_limiter)):
    check_limit(request, limiter)
    return {"questions": _run(lambda: ai.practice_questions(gen, body.subject, body.topic, body.count))}


@router.post("/topics")
def topics(body: TopicsIn, request: Request, gen: ai.Generator = Depends(get_generator), limiter: RateLimiter = Depends(get_ai_limiter)):
    check_limit(request, limiter)
    return {"topics": _run(lambda: ai.suggest_topics(gen, body.subject, body.count))}


@router.post("/check")
def check(body: CheckIn, request: Request, gen: ai.Generator = Depends(get_generator), limiter: RateLimiter = Depends(get_ai_limiter)):
    check_limit(request, limiter)
    return _run(lambda: ai.check_answer(gen, body.subject, body.topic, body.question, body.answer, body.student_answer))