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
    with engine.begin() as connection:
        connection.execute(text("ALTER TABLE users ALTER COLUMN google_id DROP NOT NULL"))
        connection.execute(text("ALTER TABLE email_otp_codes ADD COLUMN IF NOT EXISTS request_ip VARCHAR(64)"))
        connection.execute(text("ALTER TABLE raw_reviews ADD COLUMN IF NOT EXISTS external_id VARCHAR(512)"))
        connection.execute(text("ALTER TABLE raw_reviews ADD COLUMN IF NOT EXISTS source_timestamp TIMESTAMPTZ"))
        connection.execute(text("ALTER TABLE raw_reviews ADD COLUMN IF NOT EXISTS sentiment_processed BOOLEAN NOT NULL DEFAULT FALSE"))
        connection.execute(text("""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='raw_reviews' AND column_name='scraped_at') THEN
                    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='raw_reviews' AND column_name='discovered_at') THEN
                        -- Both exist due to previous failed run: copy data and drop old
                        UPDATE raw_reviews SET discovered_at = scraped_at WHERE discovered_at IS NULL;
                        ALTER TABLE raw_reviews DROP COLUMN scraped_at;
                    ELSE
                        -- Normal rename
                        ALTER TABLE raw_reviews RENAME COLUMN scraped_at TO discovered_at;
                    END IF;
                ELSE
                    -- Fresh setup or already migrated
                    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='raw_reviews' AND column_name='discovered_at') THEN
                        ALTER TABLE raw_reviews ADD COLUMN discovered_at TIMESTAMPTZ DEFAULT NOW();
                    END IF;
                END IF;
            END $$;
        """))
        connection.execute(text("""
            CREATE UNIQUE INDEX IF NOT EXISTS uix_brand_external
            ON raw_reviews(brand_id, external_id)
            WHERE external_id IS NOT NULL;
        """))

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
