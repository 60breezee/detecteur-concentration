"""Schémas Pydantic : miroir de `SessionSummary` dans packages/score (TypeScript)."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    # JSON en camelCase (comme côté TypeScript), attributs Python en snake_case.
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="ignore")


class TimelinePoint(CamelModel):
    t: float = Field(ge=0, description="Secondes depuis le début de la session")
    score: float = Field(ge=0, le=100)


class SessionSummary(CamelModel):
    started_at: datetime
    ended_at: datetime
    duration_sec: float = Field(ge=0, le=24 * 3600)
    average_score: float = Field(ge=0, le=100)
    min_score: float = Field(ge=0, le=100)
    max_score: float = Field(ge=0, le=100)
    focused_ratio: float = Field(ge=0, le=1)
    blink_count: int = Field(ge=0)
    average_blink_rate: float = Field(ge=0)
    yawn_count: int = Field(ge=0)
    distraction_count: int = Field(ge=0)
    face_absent_sec: float = Field(ge=0)
    looking_away_sec: float = Field(ge=0)
    eyes_closed_sec: float = Field(ge=0)
    timeline: list[TimelinePoint] = Field(default_factory=list, max_length=5000)

    @model_validator(mode="after")
    def check_consistency(self) -> "SessionSummary":
        if self.ended_at < self.started_at:
            raise ValueError("endedAt doit être postérieur à startedAt")
        if self.min_score > self.max_score:
            raise ValueError("minScore doit être inférieur ou égal à maxScore")
        return self


class SessionResponse(CamelModel):
    id: str
    received_at: datetime
    stored: bool
    feedback: str
    summary: SessionSummary
