from fastapi import APIRouter, Body, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, cast, Date
from typing import List
from datetime import datetime, timedelta
from sqlalchemy.exc import IntegrityError

from database import get_db
from models import User, Brand, RawReview, SentimentResult, EmotionResult, AspectResult, Alert, AiSuggestion
from schemas import BrandCreate, BrandRead
from auth import get_current_user
from scrapers.scraper_manager import VALID_SOURCES, run_scrape_only
from nlp.worker import run_ai_worker, active_workers
import threading
from pydantic import BaseModel
from nlp.sentiment_model import analyze_sentiment
from nlp.emotion_model import analyze_emotion
from nlp.absa_model import extract_aspects
from nlp.sarcasm_model import detect_sarcasm

class PlaygroundRequest(BaseModel):
    text: str
    aspects: list[str] = []


class CollectRequest(BaseModel):
    sources: list[str] | None = None

router = APIRouter(prefix="/brands", tags=["brands"])

@router.post("/playground/test")
def test_model_playground(
    req: PlaygroundRequest,
    current_user: User = Depends(get_current_user)
):
    if not req.text.strip():
        raise HTTPException(400, "Text is required")
        
    sentiment = analyze_sentiment(req.text)
    emotions = analyze_emotion(req.text)
    sarcasm = detect_sarcasm(req.text)

    top_emotion_label = "neutral"
    if emotions:
        top_emotion_label = max(emotions.items(), key=lambda x: x[1])[0]

    aspects_result = extract_aspects(req.text, req.aspects) if req.aspects else []

    is_sarcastic = sarcasm["label"] == "sarcastic" and sarcasm["confidence"] >= 0.75

    if is_sarcastic:
        if sentiment["label"] == "positive":
            summary = f"This sentence is likely sarcastic. The surface is positive, but the true intent is probably negative."
        elif sentiment["label"] == "negative":
            summary = f"This sentence is sarcastic with a negative surface. The true intent could be either positive (a compliment) or genuinely negative — context matters."
        else:
            summary = f"This sentence contains sarcasm. The true sentiment is likely negative despite the neutral tone."
    else:
        summary = f"This sentence expresses a {sentiment['label']} sentiment, driven primarily by feelings of {top_emotion_label}."

    result = {
        "sentiment": sentiment,
        "emotions": emotions,
        "sarcasm": sarcasm,
        "summary": summary,
        "aspects": aspects_result,
        "aspectsRequested": len(req.aspects) > 0
    }

    if aspects_result:
        aspect_lines = [f"  - {a['aspect'].capitalize()}: {a['sentiment_label']}" for a in aspects_result]
        summary += "\n\nAspect breakdown:\n" + "\n".join(aspect_lines)
        result["summary"] = summary

    return result

@router.post("", response_model=BrandRead)
def create_brand(
    brand_data: BrandCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    existing_brand = (
        db.query(Brand)
        .filter(Brand.user_id == current_user.id)
        .first()
    )

    if existing_brand:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Each user may only have one brand"
        )

    new_brand = Brand(
        user_id=current_user.id,
        name=brand_data.name,
        industry=brand_data.industry,
        description=brand_data.description,
        keywords=brand_data.keywords,
        competitors=brand_data.competitors,
        aspects=brand_data.aspects,
        data_sources=brand_data.data_sources
    )

    try:
        db.add(new_brand)
        db.commit()
        db.refresh(new_brand)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Each user may only have one brand"
        )

    return new_brand

@router.get("", response_model=List[BrandRead])
def list_brands(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brands = db.query(Brand).filter(Brand.user_id == current_user.id).all()
    return brands


@router.get("/me", response_model=BrandRead)
def get_my_brand(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # For now, users have one primary brand
    brand = db.query(Brand).filter(Brand.user_id == current_user.id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
    return brand

def build_compare_metrics(db: Session, brand_id: int):
    review_date_expr = cast(func.coalesce(RawReview.source_timestamp, RawReview.discovered_at), Date)

    total_reviews = db.query(RawReview).filter(RawReview.brand_id == brand_id).count()

    avg_sentiment_score = db.query(func.avg(SentimentResult.score)).filter(
        SentimentResult.brand_id == brand_id
    ).scalar() or 0
    sentiment_score_100 = round(((avg_sentiment_score + 1) / 2) * 100)

    emotions = db.query(
        func.avg(EmotionResult.happy).label("happy"),
        func.avg(EmotionResult.angry).label("angry"),
        func.avg(EmotionResult.sad).label("sad"),
        func.avg(EmotionResult.fear).label("fear"),
        func.avg(EmotionResult.surprise).label("surprise")
    ).filter(EmotionResult.brand_id == brand_id).first()

    emotion_map = {
        "Happy": (emotions.happy if emotions and emotions.happy is not None else 0),
        "Angry": (emotions.angry if emotions and emotions.angry is not None else 0),
        "Sad": (emotions.sad if emotions and emotions.sad is not None else 0),
        "Fear": (emotions.fear if emotions and emotions.fear is not None else 0),
        "Surprise": (emotions.surprise if emotions and emotions.surprise is not None else 0)
    }
    top_emotion = max(emotion_map, key=emotion_map.get) if any(emotion_map.values()) else "N/A"

    aspect_avg_rows = db.query(
        AspectResult.aspect,
        func.avg(AspectResult.sentiment_score).label("avg_score")
    ).filter(
        AspectResult.brand_id == brand_id
    ).group_by(AspectResult.aspect).all()
    aspect_avg_dict = {row[0].capitalize(): round(row[1], 3) for row in aspect_avg_rows if row[0]}

    top_aspect = "N/A"
    if aspect_avg_dict:
        top_aspect = max(aspect_avg_dict, key=aspect_avg_dict.get)

    timeline_rows = db.query(
        review_date_expr.label("d"),
        func.avg(SentimentResult.score).label("avg_score")
    ).join(
        SentimentResult, SentimentResult.review_id == RawReview.id
    ).filter(
        RawReview.brand_id == brand_id
    ).group_by("d").order_by("d").limit(15).all()
    timeline = [{"date": row[0].strftime("%b %d"), "score": round(((row[1] + 1) / 2) * 100, 2)} for row in timeline_rows if row[0]]

    return {
        "summary": {
            "score": sentiment_score_100,
            "reviews": total_reviews,
            "emotion": top_emotion,
            "topAspect": top_aspect
        },
        "aspectAvg": aspect_avg_dict,
        "timeline": timeline
    }

def build_compare_metrics_for_term(db: Session, brand_id: int, term: str):
    term_value = (term or "").strip()
    if not term_value:
        return {
            "summary": {"score": 0, "reviews": 0, "emotion": "N/A", "topAspect": "N/A"},
            "aspectAvg": {},
            "timeline": []
        }

    mention_filter = RawReview.text.ilike(f"%{term_value}%")
    review_ids_subquery = db.query(RawReview.id).filter(
        RawReview.brand_id == brand_id,
        mention_filter
    ).subquery()

    review_ids_query = db.query(review_ids_subquery.c.id)

    total_reviews = db.query(RawReview).filter(
        RawReview.brand_id == brand_id,
        mention_filter
    ).count()

    avg_sentiment_score = db.query(func.avg(SentimentResult.score)).filter(
        SentimentResult.review_id.in_(review_ids_query)
    ).scalar() or 0
    sentiment_score_100 = round(((avg_sentiment_score + 1) / 2) * 100)

    emotions = db.query(
        func.avg(EmotionResult.happy).label("happy"),
        func.avg(EmotionResult.angry).label("angry"),
        func.avg(EmotionResult.sad).label("sad"),
        func.avg(EmotionResult.fear).label("fear"),
        func.avg(EmotionResult.surprise).label("surprise")
    ).filter(
        EmotionResult.review_id.in_(review_ids_query)
    ).first()

    emotion_map = {
        "Happy": (emotions.happy if emotions and emotions.happy is not None else 0),
        "Angry": (emotions.angry if emotions and emotions.angry is not None else 0),
        "Sad": (emotions.sad if emotions and emotions.sad is not None else 0),
        "Fear": (emotions.fear if emotions and emotions.fear is not None else 0),
        "Surprise": (emotions.surprise if emotions and emotions.surprise is not None else 0)
    }
    top_emotion = max(emotion_map, key=emotion_map.get) if any(emotion_map.values()) else "N/A"

    aspect_avg_rows = db.query(
        AspectResult.aspect,
        func.avg(AspectResult.sentiment_score).label("avg_score")
    ).filter(
        AspectResult.review_id.in_(review_ids_query)
    ).group_by(AspectResult.aspect).all()
    aspect_avg_dict = {row[0].capitalize(): round(row[1], 3) for row in aspect_avg_rows if row[0]}

    top_aspect = "N/A"
    if aspect_avg_dict:
        top_aspect = max(aspect_avg_dict, key=aspect_avg_dict.get)

    timeline_rows = db.query(
        cast(func.coalesce(RawReview.source_timestamp, RawReview.discovered_at), Date).label("d"),
        func.avg(SentimentResult.score).label("avg_score")
    ).join(
        SentimentResult, SentimentResult.review_id == RawReview.id
    ).filter(
        RawReview.brand_id == brand_id,
        mention_filter
    ).group_by("d").order_by("d").limit(15).all()
    timeline = [{"date": row[0].strftime("%b %d"), "score": round(((row[1] + 1) / 2) * 100, 2)} for row in timeline_rows if row[0]]

    return {
        "summary": {
            "score": sentiment_score_100,
            "reviews": total_reviews,
            "emotion": top_emotion,
            "topAspect": top_aspect
        },
        "aspectAvg": aspect_avg_dict,
        "timeline": timeline
    }

@router.get("/compare/metrics")
def get_compare_metrics(
    brand_a_id: int = Query(...),
    brand_b_id: int = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if brand_a_id == brand_b_id:
        raise HTTPException(status_code=400, detail="Select two different brands for comparison")

    brands = db.query(Brand).filter(
        Brand.id.in_([brand_a_id, brand_b_id]),
        Brand.user_id == current_user.id
    ).all()

    if len(brands) != 2:
        raise HTTPException(status_code=404, detail="One or both brands not found")

    brand_map = {b.id: b for b in brands}
    brand_a = brand_map[brand_a_id]
    brand_b = brand_map[brand_b_id]

    metrics_a = build_compare_metrics(db, brand_a_id)
    metrics_b = build_compare_metrics(db, brand_b_id)

    common_aspects = sorted(set(metrics_a["aspectAvg"].keys()) | set(metrics_b["aspectAvg"].keys()))
    if len(common_aspects) > 6:
        common_aspects = common_aspects[:6]

    radar_data = []
    for aspect in common_aspects:
        a_score = metrics_a["aspectAvg"].get(aspect, 0)
        b_score = metrics_b["aspectAvg"].get(aspect, 0)
        radar_data.append({
            "subject": aspect,
            "A": round(((a_score + 1) / 2) * 100, 2),
            "B": round(((b_score + 1) / 2) * 100, 2),
            "fullMark": 100
        })

    timeline_dict = {}
    for point in metrics_a["timeline"]:
        timeline_dict.setdefault(point["date"], {"date": point["date"], "A": None, "B": None})
        timeline_dict[point["date"]]["A"] = point["score"]
    for point in metrics_b["timeline"]:
        timeline_dict.setdefault(point["date"], {"date": point["date"], "A": None, "B": None})
        timeline_dict[point["date"]]["B"] = point["score"]

    timeline_data = list(timeline_dict.values())[-15:]

    aspect_comparison = []
    for aspect in common_aspects:
        a_score = metrics_a["aspectAvg"].get(aspect, 0)
        b_score = metrics_b["aspectAvg"].get(aspect, 0)
        aspect_comparison.append({
            "aspect": aspect,
            "scoreA": round(((a_score + 1) / 2) * 10, 2),
            "scoreB": round(((b_score + 1) / 2) * 10, 2)
        })

    return {
        "brandA": {"id": brand_a.id, "name": brand_a.name, **metrics_a["summary"]},
        "brandB": {"id": brand_b.id, "name": brand_b.name, **metrics_b["summary"]},
        "radarData": radar_data,
        "timelineData": timeline_data,
        "aspectComparison": aspect_comparison
    }

@router.get("/{brand_id}/compare_competitor")
def compare_with_competitor(
    brand_id: int,
    competitor: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")

    competitor_name = competitor.strip()
    if not competitor_name:
        raise HTTPException(status_code=400, detail="Competitor is required")

    metrics_brand = build_compare_metrics_for_term(db, brand_id, brand.name)
    metrics_competitor = build_compare_metrics_for_term(db, brand_id, competitor_name)

    common_aspects = sorted(set(metrics_brand["aspectAvg"].keys()) | set(metrics_competitor["aspectAvg"].keys()))
    if len(common_aspects) > 6:
        common_aspects = common_aspects[:6]

    radar_data = []
    for aspect in common_aspects:
        a_score = metrics_brand["aspectAvg"].get(aspect, 0)
        b_score = metrics_competitor["aspectAvg"].get(aspect, 0)
        radar_data.append({
            "subject": aspect,
            "A": round(((a_score + 1) / 2) * 100, 2),
            "B": round(((b_score + 1) / 2) * 100, 2),
            "fullMark": 100
        })

    timeline_dict = {}
    for point in metrics_brand["timeline"]:
        timeline_dict.setdefault(point["date"], {"date": point["date"], "A": None, "B": None})
        timeline_dict[point["date"]]["A"] = point["score"]
    for point in metrics_competitor["timeline"]:
        timeline_dict.setdefault(point["date"], {"date": point["date"], "A": None, "B": None})
        timeline_dict[point["date"]]["B"] = point["score"]

    timeline_data = list(timeline_dict.values())[-15:]

    aspect_comparison = []
    for aspect in common_aspects:
        a_score = metrics_brand["aspectAvg"].get(aspect, 0)
        b_score = metrics_competitor["aspectAvg"].get(aspect, 0)
        aspect_comparison.append({
            "aspect": aspect,
            "scoreA": round(((a_score + 1) / 2) * 10, 2),
            "scoreB": round(((b_score + 1) / 2) * 10, 2)
        })

    return {
        "brandA": {"id": brand.id, "name": brand.name, **metrics_brand["summary"]},
        "brandB": {"id": None, "name": competitor_name, **metrics_competitor["summary"]},
        "radarData": radar_data,
        "timelineData": timeline_data,
        "aspectComparison": aspect_comparison
    }

@router.get("/{brand_id}", response_model=BrandRead)
def get_brand(
    brand_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
    return brand

@router.put("/{brand_id}", response_model=BrandRead)
def update_brand(
    brand_id: int,
    brand_data: BrandCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
        
    brand.name = brand_data.name
    brand.industry = brand_data.industry
    brand.description = brand_data.description
    brand.keywords = brand_data.keywords
    brand.competitors = brand_data.competitors
    brand.aspects = brand_data.aspects
    brand.data_sources = brand_data.data_sources

    db.commit()
    db.refresh(brand)
    return brand

@router.post("/{brand_id}/collect")
def collect_brand_data(
    brand_id: int,
    req: CollectRequest | None = Body(default=None),
    sources: List[str] | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")

    if brand_id in active_workers:
        raise HTTPException(status_code=409, detail="AI worker already running for this brand. Check /worker_progress.")

    requested = req.sources if (req and req.sources is not None) else sources
    if requested is not None:
        normalized = []
        for item in requested:
            key = (item or "").strip().lower()
            if key and key not in normalized:
                normalized.append(key)
        invalid = [k for k in normalized if k not in VALID_SOURCES]
        if invalid:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid data source(s): {', '.join(invalid)}. Valid options: {', '.join(VALID_SOURCES)}."
            )
        if not normalized:
            raise HTTPException(status_code=400, detail="Select at least one data source to collect.")
        active_sources = normalized
    else:
        brand_sources = brand.data_sources or {}
        active_sources = [k for k in VALID_SOURCES if brand_sources.get(k)]
        if not active_sources:
            raise HTTPException(status_code=400, detail="No enabled data sources configured for this brand.")

    inserted = run_scrape_only(brand_id, db, selected_sources=active_sources)
    
    thread = threading.Thread(target=run_ai_worker, args=(brand_id,))
    thread.daemon = True
    thread.start()
    
    return {
        "message": f"Scraping complete for {brand.name} ({', '.join(active_sources)}). {inserted} new items queued for AI processing.",
        "queued": inserted,
        "sources": active_sources,
    }


@router.post("/{brand_id}/process")
def process_brand_data(
    brand_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")

    if brand_id in active_workers:
        raise HTTPException(status_code=409, detail="AI worker already running for this brand. Check /worker_progress.")

    pending_count = db.query(RawReview).filter(
        RawReview.brand_id == brand_id,
        RawReview.sentiment_processed == False
    ).count()

    thread = threading.Thread(target=run_ai_worker, args=(brand_id,))
    thread.daemon = True
    thread.start()

    return {
        "message": f"Analysis started for existing scraped data on {brand.name}.",
        "queued": pending_count
    }


@router.get("/{brand_id}/worker_progress")
def get_worker_progress(
    brand_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")

    total = db.query(RawReview).filter(RawReview.brand_id == brand_id).count()
    processed = db.query(RawReview).filter(
        RawReview.brand_id == brand_id,
        RawReview.sentiment_processed == True
    ).count()
    pending = total - processed
    percent = int((processed / total) * 100) if total > 0 else 0

    return {
        "total": total,
        "processed": processed,
        "pending": pending,
        "percent": percent
    }

def format_source_name(source: str) -> str:
    """Normalize source values for stable frontend filter labels."""
    if not source:
        return "Unknown"
    normalized = source.strip().lower()
    mapping = {
        "youtube": "YouTube",
        "reddit": "Reddit",
        "news": "News",
        "rss": "RSS"
    }
    return mapping.get(normalized, source.strip().title())

def normalize_source_filter(source: str) -> str:
    """Map UI source label/query value to canonical DB source."""
    if not source:
        return "all"
    normalized = source.strip().lower()
    mapping = {
        "all": "all",
        "youtube": "youtube",
        "reddit": "reddit",
        "news": "news",
        "rss": "rss"
    }
    return mapping.get(normalized, normalized)

def canonical_source_order():
    return ["YouTube", "Reddit", "News", "RSS"]

def _latest_sentiment_join(db: Session, brand_id: int):
    """One row per review — avoids duplicate rows when multiple SentimentResult exist."""
    latest_sr = (
        db.query(
            SentimentResult.review_id,
            func.max(SentimentResult.id).label("sentiment_id"),
        )
        .filter(SentimentResult.brand_id == brand_id)
        .group_by(SentimentResult.review_id)
        .subquery()
    )
    return (
        db.query(RawReview, SentimentResult)
        .join(latest_sr, RawReview.id == latest_sr.c.review_id)
        .join(SentimentResult, SentimentResult.id == latest_sr.c.sentiment_id)
        .filter(RawReview.brand_id == brand_id)
    )


def parse_date_range(date_range: str) -> int:
    """Convert UI date range to day window."""
    mapping = {"7d": 7, "30d": 30, "90d": 90}
    return mapping.get((date_range or "").strip().lower(), 30)

def compute_date_cutoff(days: int):
    return datetime.utcnow().date() - timedelta(days=days - 1)

@router.get("/{brand_id}/dashboard_metrics")
def get_dashboard_metrics(
    brand_id: int,
    date_range: str = Query(default="7d"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify ownership
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand: raise HTTPException(404, "Brand not found")

    days = parse_date_range(date_range)
    cutoff_date = compute_date_cutoff(days)
    review_date_expr = cast(func.coalesce(RawReview.source_timestamp, RawReview.discovered_at), Date)

    # Overall Count (within selected date range)
    total_reviews = db.query(RawReview).filter(
        RawReview.brand_id == brand_id,
        review_date_expr >= cutoff_date
    ).count()
    alert_count = db.query(Alert).filter(Alert.brand_id == brand_id, Alert.resolved == False).count()

    # Sources
    sources_query = db.query(RawReview.source, func.count(RawReview.id)).filter(
        RawReview.brand_id == brand_id,
        review_date_expr >= cutoff_date
    ).group_by(RawReview.source).all()
    topSources = [{"name": s[0], "count": s[1]} for s in sources_query]

    # Emotion Averages
    emotions = db.query(
        func.avg(EmotionResult.happy).label('h'),
        func.avg(EmotionResult.angry).label('a'),
        func.avg(EmotionResult.sad).label('s'),
        func.avg(EmotionResult.fear).label('f'),
        func.avg(EmotionResult.surprise).label('sur')
    ).join(RawReview, RawReview.id == EmotionResult.review_id).filter(
        EmotionResult.brand_id == brand_id,
        review_date_expr >= cutoff_date
    ).first()
    
    emotionData = []
    if emotions and emotions.h is not None:
        tot = sum([emotions.h, emotions.a, emotions.s, emotions.f, emotions.sur])
        if tot > 0:
            emotionData = [
                {"name": "Happy", "value": round((emotions.h/tot)*100), "fill": "#22c55e"},
                {"name": "Angry", "value": round((emotions.a/tot)*100), "fill": "#ef4444"},
                {"name": "Sad", "value": round((emotions.s/tot)*100), "fill": "#3b82f6"},
                {"name": "Fear", "value": round((emotions.f/tot)*100), "fill": "#a855f7"},
                {"name": "Surprise", "value": round((emotions.sur/tot)*100), "fill": "#f59e0b"}
            ]

    # 7-day Sentiment Trailing
    # Fast grouping by date
    sentiments_by_date = db.query(
        cast(func.coalesce(RawReview.source_timestamp, RawReview.discovered_at), Date).label('d'),
        SentimentResult.label,
        func.count(SentimentResult.id)
    ).join(SentimentResult, RawReview.id == SentimentResult.review_id).filter(
        RawReview.brand_id == brand_id,
        review_date_expr >= cutoff_date
    ).group_by('d', SentimentResult.label).order_by('d').all()

    s_dict = {}
    for row in sentiments_by_date:
        d_str = row[0].strftime("%b %d") if row[0] else "Unknown"
        if d_str not in s_dict: s_dict[d_str] = {"date": d_str, "positive": 0, "neutral": 0, "negative": 0}
        s_dict[d_str][row[1]] = row[2]

    sentimentData = list(s_dict.values())

    return {
        "totalReviews": total_reviews,
        "alertCount": alert_count,
        "topSources": topSources,
        "emotionData": emotionData,
        "sentimentData": sentimentData
    }

@router.get("/{brand_id}/sentiment")
def get_sentiment_metrics(
    brand_id: int,
    source: str = Query(default="all"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand: raise HTTPException(404)
    source_filter = normalize_source_filter(source)

    # Always provide a stable source list for UI filter chips.
    selected_sources = []
    brand_sources_cfg = brand.data_sources or {}
    for source_key, enabled in brand_sources_cfg.items():
        if enabled:
            selected_sources.append(format_source_name(source_key))

    if not selected_sources:
        selected_sources = canonical_source_order()

    source_filters = ["All"]
    for label in canonical_source_order():
        if label in selected_sources and label not in source_filters:
            source_filters.append(label)

    # Keep any additional source labels that exist in DB, after canonical options.
    source_rows = db.query(RawReview.source).filter(RawReview.brand_id == brand.id).distinct().all()
    for row in source_rows:
        label = format_source_name(row[0])
        if label not in source_filters:
            source_filters.append(label)

    # No date filter — return ALL processed data (one sentiment row per review)
    joined_query = _latest_sentiment_join(db, brand.id)

    if source_filter != "all":
        joined_query = joined_query.filter(func.lower(RawReview.source) == source_filter)

    # Distribution Pie
    dist_query = joined_query.with_entities(
        SentimentResult.label, func.count(RawReview.id)
    ).group_by(SentimentResult.label).all()
    d_dict = {row[0]: row[1] for row in dist_query}
    tot = sum(d_dict.values())
    sentimentDistribution = []
    if tot > 0:
        sentimentDistribution = [
            {"name": "Positive", "value": round((d_dict.get('positive', 0)/tot)*100), "color": "#22c55e"},
            {"name": "Neutral", "value": round((d_dict.get('neutral', 0)/tot)*100), "color": "#9ca3af"},
            {"name": "Negative", "value": round((d_dict.get('negative', 0)/tot)*100), "color": "#ef4444"}
        ]

    # Polarity Chart — group by date, show up to 30 points
    polarity_query = joined_query.with_entities(
        cast(func.coalesce(RawReview.source_timestamp, RawReview.discovered_at), Date).label('d'),
        func.avg(SentimentResult.score)
    ).group_by('d').order_by('d').limit(30).all()

    polarityData = [{"date": row[0].strftime("%b %d") if row[0] else "", "score": round(row[1], 2)} for row in polarity_query]

    # Recent Reviews Table
    total_filtered_reviews = joined_query.count()
    total_pages = max(1, (total_filtered_reviews + page_size - 1) // page_size)
    current_page = min(page, total_pages)
    offset = (current_page - 1) * page_size

    table_query = joined_query.order_by(RawReview.id.desc()).offset(offset).limit(page_size).all()
    reviews = []
    for r, s in table_query:
        reviews.append({
            "id": r.id,
            "source": format_source_name(r.source),
            "date": str((r.source_timestamp or r.discovered_at).date()),
            "text": r.text,
            "sentiment": s.label,
            "confidence": round(s.confidence * 100) if s.confidence else 0
        })

    return {
        "sentimentDistribution": sentimentDistribution,
        "polarityData": polarityData,
        "reviews": reviews,
        "sources": source_filters,
        "pagination": {
            "page": current_page,
            "pageSize": page_size,
            "totalItems": total_filtered_reviews,
            "totalPages": total_pages
        }
    }

@router.get("/{brand_id}/aspects")
def get_aspect_metrics(
    brand_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand: raise HTTPException(404)

    aspect_query = db.query(
        AspectResult.aspect,
        func.avg(AspectResult.sentiment_score)
    ).filter(AspectResult.brand_id == brand_id).group_by(AspectResult.aspect).all()

    # Formatted exactly for your 2D Heatmap component expectation (e.g. heatmapData = {"BrandName": {"Camera": 0.5}} )
    heatmap_obj = {brand.name: {}}
    for row in aspect_query:
        heatmap_obj[brand.name][row[0].capitalize()] = round(row[1], 2)

    distribution_rows = db.query(
        AspectResult.aspect,
        AspectResult.sentiment_label,
        func.count(AspectResult.id)
    ).filter(
        AspectResult.brand_id == brand_id
    ).group_by(
        AspectResult.aspect, AspectResult.sentiment_label
    ).all()

    distribution_map = {}
    for aspect, sentiment_label, count in distribution_rows:
        if not aspect:
            continue
        key = aspect.capitalize()
        if key not in distribution_map:
            distribution_map[key] = {"aspect": key, "positive": 0, "neutral": 0, "negative": 0}
        normalized = (sentiment_label or "").strip().lower()
        if normalized in ("positive", "neutral", "negative"):
            distribution_map[key][normalized] = int(count)

    sample_review_rows = db.query(
        AspectResult.id,
        AspectResult.aspect,
        RawReview.text
    ).join(
        RawReview, RawReview.id == AspectResult.review_id
    ).filter(
        AspectResult.brand_id == brand_id
    ).order_by(
        AspectResult.id.desc()
    ).limit(200).all()

    sample_reviews = []
    for row in sample_review_rows:
        sample_reviews.append({
            "id": row[0],
            "aspect": (row[1] or "").capitalize(),
            "text": row[2] or ""
        })

    return {
        "heatmapData": heatmap_obj,
        "aspectDistribution": list(distribution_map.values()),
        "reviews": sample_reviews
    }

@router.get("/{brand_id}/alerts")
def get_brand_alerts(
    brand_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand: raise HTTPException(404)

    # Bring in alert + nested ai suggestions
    alerts_query = db.query(Alert).filter(Alert.brand_id == brand_id).order_by(Alert.triggered_at.desc()).all()
    results = []
    
    # No date filter — show full sentiment timeline across all processed data
    review_date_expr = cast(func.coalesce(RawReview.source_timestamp, RawReview.discovered_at), Date)


    sentiment_timeline_rows = db.query(
        review_date_expr.label('d'),
        func.avg(SentimentResult.score)
    ).join(SentimentResult, RawReview.id == SentimentResult.review_id).filter(
        RawReview.brand_id == brand_id
    ).group_by('d').order_by('d').limit(60).all()

    chart_data = [
        {
            "day": row[0].strftime("%b %d"),
            "score": round(((row[1] + 1) / 2) * 100, 2)
        }
        for row in sentiment_timeline_rows if row[0]
    ]

    for a in alerts_query:
        # fetch the ai suggestion if generated
        ai_sug = db.query(AiSuggestion).filter(AiSuggestion.alert_id == a.id).first()
        sug_arr = []
        if ai_sug and ai_sug.suggestion_text:
            import re
            lines = ai_sug.suggestion_text.split('\n')
            # clean out numbers from list strings for clean ui rendering
            sug_arr = [re.sub(r'^\d+\.\s*\**', '', l).replace('**', '').strip() for l in lines if l.strip()]

        results.append({
            "id": a.id,
            "brand": brand.name,
            "title": a.description,
            "date": a.triggered_at.strftime("%Y-%m-%d %H:%M"),
            "severity": "High", # Volatility standard deviation spikes are High inherently
            "resolved": a.resolved,
            "summary": f"Statistical variance anomaly registered across aggregated streams.",
            "suggestions": sug_arr,
            "chartData": chart_data
        })

    return results

@router.patch("/{brand_id}/alerts/{alert_id}")
def update_alert_resolution(
    brand_id: int,
    alert_id: int,
    resolved: bool = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand:
        raise HTTPException(404, "Brand not found")

    alert = db.query(Alert).filter(Alert.id == alert_id, Alert.brand_id == brand_id).first()
    if not alert:
        raise HTTPException(404, "Alert not found")

    alert.resolved = resolved
    alert.resolved_at = datetime.utcnow() if resolved else None
    db.commit()

    return {"id": alert.id, "resolved": alert.resolved}
