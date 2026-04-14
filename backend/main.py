from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Force load environment variables from .env into os.getenv
load_dotenv()

from database import Base, engine
from routers import auth, brands

app = FastAPI(title="Aura Backend API")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    Base.metadata.create_all(bind=engine)

# Include Routers
app.include_router(auth.router)
app.include_router(brands.router)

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
