import re

from pydantic import BaseModel, Field, field_validator

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _email(v: str) -> str:
    v = v.strip().lower()
    if len(v) > 254 or not _EMAIL_RE.match(v):
        raise ValueError("Enter a valid email address")
    return v


class RegisterIn(BaseModel):
    email: str
    password: str = Field(min_length=8, max_length=128)
    name: str = Field(min_length=1, max_length=60)

    @field_validator("email")
    @classmethod
    def _e(cls, v: str) -> str:
        return _email(v)

    @field_validator("name")
    @classmethod
    def _n(cls, v: str) -> str:
        v = " ".join(v.split())
        if not v:
            raise ValueError("Name must not be empty")
        return v


class LoginIn(BaseModel):
    email: str
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def _e(cls, v: str) -> str:
        return v.strip().lower()


class UserOut(BaseModel):
    id: int
    email: str
    name: str


class TokenOut(BaseModel):
    token: str
    user: UserOut


class DataIn(BaseModel):
    data: dict


def _text(v: str) -> str:
    v = " ".join(v.split())
    if not v:
        raise ValueError("must not be empty")
    return v


class TeachersIn(BaseModel):
    subject: str = Field(min_length=1, max_length=60)
    level: str = "beginner"

    @field_validator("subject")
    @classmethod
    def _subject(cls, v: str) -> str:
        return _text(v)

    @field_validator("level")
    @classmethod
    def _level(cls, v: str) -> str:
        if v not in ("beginner", "intermediate", "advanced"):
            raise ValueError("level must be beginner, intermediate or advanced")
        return v


class QuestionsIn(BaseModel):
    subject: str = Field(min_length=1, max_length=60)
    topic: str = Field(min_length=1, max_length=120)
    count: int = Field(default=5, ge=1, le=10)

    @field_validator("subject", "topic")
    @classmethod
    def _texts(cls, v: str) -> str:
        return _text(v)


class TopicsIn(BaseModel):
    subject: str = Field(min_length=1, max_length=60)
    count: int = Field(default=10, ge=3, le=15)

    @field_validator("subject")
    @classmethod
    def _subject(cls, v: str) -> str:
        return _text(v)


class CheckIn(BaseModel):
    subject: str = Field(min_length=1, max_length=60)
    topic: str = Field(min_length=1, max_length=120)
    question: str = Field(min_length=1, max_length=400)
    answer: str = Field(min_length=1, max_length=600)
    student_answer: str = Field(min_length=1, max_length=1000)

    @field_validator("subject", "topic", "question", "answer", "student_answer")
    @classmethod
    def _texts(cls, v: str) -> str:
        return _text(v)