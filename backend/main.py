from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from sqlalchemy import text
import os

# Force load environment variables from .env into os.getenv
load_dotenv(override=True)

from database import Base, engine
from routers import auth, brands

app = FastAPI(title="Aura Backend API")

# Enable CORS for frontend

def _parse_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS")
    if not raw:
        raise RuntimeError("CORS_ORIGINS environment variable is not set.")

    origins = [origin.strip() for origin in raw.split(",") if origin.strip()]
    if not origins:
        raise RuntimeError("CORS_ORIGINS must include at least one origin.")
    return origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=_parse_cors_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

@app.on_event("startup")
def startup_event():
    Base.metadata.create_all(bind=engine)
    # deleted the code as those migrations are already applied to the database and upgrade to alembic

# Include Routers
app.include_router(auth.router)
app.include_router(brands.router)

import nlp.worker

@app.on_event("shutdown")
def shutdown_event():
    print("Server shutting down. Halting NLP worker...")
    nlp.worker.is_shutting_down = True

@app.get("/")
def root():
    return {
        "message": "Aura Backend API",
        "docs": "http://localhost:8000/docs",
        "status": "running"
    }

@app.get("/health")
def health_check():
    return {"status": "ok"}
