from sqlalchemy import Column, Integer, String, Text, DateTime, Float, Boolean, ForeignKey
from sqlalchemy.types import JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False)
    name = Column(String(255), nullable=False)
    google_id = Column(String(255), unique=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    brands = relationship("Brand", back_populates="user")


class Brand(Base):
    __tablename__ = "brands"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    name = Column(String(255), nullable=False)
    industry = Column(String(255))
    description = Column(Text)
    keywords = Column(JSON) # Storing array of strings e.g. ["Nike", "swoosh"]
    competitors = Column(JSON)
    aspects = Column(JSON)
    data_sources = Column(JSON) # e.g. {"youtube": True, "reddit": False}
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="brands")
    reviews = relationship("RawReview", back_populates="brand")


class RawReview(Base):
    __tablename__ = "raw_reviews"
    id = Column(Integer, primary_key=True, index=True)
    brand_id = Column(Integer, ForeignKey("brands.id"))
    source = Column(String(100)) # youtube, reddit, etc
    text = Column(Text)
    author = Column(String(255))
    url = Column(String(1024))
    published_date = Column(DateTime(timezone=True))
    scraped_at = Column(DateTime(timezone=True), server_default=func.now())
    
    brand = relationship("Brand", back_populates="reviews")


class SentimentResult(Base):
    __tablename__ = "sentiment_results"
    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(Integer, ForeignKey("raw_reviews.id"))
    brand_id = Column(Integer, ForeignKey("brands.id"))
    label = Column(String(50)) # positive/neutral/negative
    score = Column(Float) # -1 to 1
    confidence = Column(Float) # 0 to 1


class EmotionResult(Base):
    __tablename__ = "emotion_results"
    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(Integer, ForeignKey("raw_reviews.id"))
    brand_id = Column(Integer, ForeignKey("brands.id"))
    happy = Column(Float)
    angry = Column(Float)
    sad = Column(Float)
    fear = Column(Float)
    surprise = Column(Float)


class AspectResult(Base):
    __tablename__ = "aspect_results"
    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(Integer, ForeignKey("raw_reviews.id"))
    brand_id = Column(Integer, ForeignKey("brands.id"))
    aspect = Column(String(100))
    sentiment_label = Column(String(50))
    sentiment_score = Column(Float)


class Alert(Base):
    __tablename__ = "alerts"
    id = Column(Integer, primary_key=True, index=True)
    brand_id = Column(Integer, ForeignKey("brands.id"))
    alert_type = Column(String(100))
    severity = Column(String(50)) # high/medium/low
    description = Column(Text)
    triggered_at = Column(DateTime(timezone=True), server_default=func.now())
    resolved = Column(Boolean, default=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)


class AiSuggestion(Base):
    __tablename__ = "ai_suggestions"
    id = Column(Integer, primary_key=True, index=True)
    alert_id = Column(Integer, ForeignKey("alerts.id"))
    suggestion_text = Column(Text)
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
