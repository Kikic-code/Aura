from typing import Optional

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import Base, engine, get_db
from models import Article


class ArticleCreate(BaseModel):
    source: str
    title: str
    description: Optional[str] = None
    content: Optional[str] = None
    published_at: Optional[str] = None
    url: Optional[str] = None


class ArticleRead(ArticleCreate):
    id: int

    class Config:
        from_attributes = True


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


@app.post("/articles", response_model=ArticleRead)
def create_article(article: ArticleCreate, db: Session = Depends(get_db)):
    db_article = Article(**article.dict())
    db.add(db_article)
    db.commit()
    db.refresh(db_article)
    return db_article


@app.get("/articles", response_model=list[ArticleRead])
def list_articles(skip: int = 0, limit: int = 10, db: Session = Depends(get_db)):
    return db.query(Article).offset(skip).limit(limit).all()
