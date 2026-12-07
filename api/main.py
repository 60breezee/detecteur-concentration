from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
import os

app = FastAPI(
    title="Détecteur de Concentration API",
    description="API pour enregistrer les sessions de concentration",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class SessionData(BaseModel):
    start_time: int = Field(..., description="Timestamp de début (ms)")
    end_time: int = Field(..., description="Timestamp de fin (ms)")
    duration: int = Field(..., description="Durée en ms")
    average_score: int = Field(..., ge=0, le=100, description="Score moyen")
    min_score: int = Field(..., ge=0, le=100, description="Score minimum")
    max_score: int = Field(..., ge=0, le=100, description="Score maximum")
    alert_count: int = Field(..., ge=0, description="Nombre d'alertes")
    total_alert_duration: int = Field(..., ge=0, description="Durée totale d'alerte en ms")
    blinks: int = Field(..., ge=0, description="Nombre de clignements")
    user_id: Optional[str] = Field(None, description="ID utilisateur optionnel")

class HealthResponse(BaseModel):
    status: str
    timestamp: str
    version: str

class SessionResponse(BaseModel):
    id: str
    message: str
    timestamp: str

sessions_storage = []

@app.get("/api/health", response_model=HealthResponse)
async def health_check():
    return {
        "status": "ok",
        "timestamp": datetime.utcnow().isoformat(),
        "version": "1.0.0"
    }

@app.post("/api/sessions", response_model=SessionResponse)
async def create_session(session: SessionData):
    session_id = f"session_{len(sessions_storage) + 1}_{int(datetime.utcnow().timestamp())}"
    
    sessions_storage.append({
        "id": session_id,
        "data": session.model_dump(),
        "created_at": datetime.utcnow().isoformat()
    })
    
    return {
        "id": session_id,
        "message": "Session enregistrée avec succès",
        "timestamp": datetime.utcnow().isoformat()
    }

@app.get("/")
async def root():
    return {
        "message": "API Détecteur de Concentration",
        "endpoints": {
            "health": "/api/health",
            "sessions": "/api/sessions"
        }
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
