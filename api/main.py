"""API Python du détecteur de concentration (FastAPI, déployée sur Vercel).

Les routes gardent le préfixe /api : sur Vercel, le chemin d'origine est
transmis tel quel au service Python.
"""

from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from schemas import SessionResponse, SessionSummary

VERSION = "0.1.0"

app = FastAPI(
    title="Détecteur de concentration — API",
    version=VERSION,
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    redoc_url=None,
)

# Utile pour l'app mobile (Expo) et le dev local. À restreindre plus tard.
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

router = APIRouter(prefix="/api")


@router.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "detecteur-concentration-api",
        "version": VERSION,
        "time": datetime.now(timezone.utc).isoformat(),
    }


def feedback_for(summary: SessionSummary) -> str:
    """Petit retour textuel (règles simples, en attendant le modèle scikit-learn)."""
    if summary.duration_sec < 30:
        return "Session courte : essayez au moins quelques minutes pour un bilan fiable."
    if summary.average_score >= 75:
        return "Excellente concentration, continuez comme ça !"
    if summary.eyes_closed_sec > 10 or summary.yawn_count >= 3:
        return "Signes de fatigue détectés : une pause serait bénéfique."
    if summary.looking_away_sec + summary.face_absent_sec > summary.duration_sec * 0.3:
        return "Vous avez souvent quitté l'écran des yeux : éloignez les distractions."
    if summary.average_score >= 50:
        return "Concentration correcte, avec quelques baisses d'attention."
    return "Concentration faible : essayez des sessions plus courtes (méthode Pomodoro)."


@router.post("/sessions", response_model=SessionResponse, status_code=201)
def create_session(summary: SessionSummary) -> SessionResponse:
    # Pas encore de base de données : la persistance (Supabase) arrive à l'étape 2.
    return SessionResponse(
        id=str(uuid.uuid4()),
        received_at=datetime.now(timezone.utc),
        stored=False,
        feedback=feedback_for(summary),
        summary=summary,
    )


app.include_router(router)
