from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import User, Brand, RawReview, SentimentResult, EmotionResult, AspectResult, Alert, AiSuggestion
from schemas import BrandCreate, BrandRead
from auth import get_current_user
from scrapers.scraper_manager import run_collection

router = APIRouter(prefix="/brands", tags=["brands"])

@router.post("", response_model=BrandRead)
def create_brand(
    brand_data: BrandCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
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
    db.add(new_brand)
    db.commit()
    db.refresh(new_brand)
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
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
        
    success = run_collection(brand_id, db)
    if not success:
        raise HTTPException(status_code=500, detail="Failed to run data collection.")
        
    return {"message": f"Data collection for {brand.name} completed successfully."}

from sqlalchemy import func, cast, Date

@router.get("/{brand_id}/dashboard_metrics")
def get_dashboard_metrics(
    brand_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify ownership
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand: raise HTTPException(404, "Brand not found")

    # Overall Count
    total_reviews = db.query(RawReview).filter(RawReview.brand_id == brand_id).count()
    alert_count = db.query(Alert).filter(Alert.brand_id == brand_id, Alert.resolved == False).count()

    # Sources
    sources_query = db.query(RawReview.source, func.count(RawReview.id)).filter(RawReview.brand_id == brand_id).group_by(RawReview.source).all()
    topSources = [{"name": s[0], "count": s[1]} for s in sources_query]

    # Emotion Averages
    emotions = db.query(
        func.avg(EmotionResult.happy).label('h'),
        func.avg(EmotionResult.angry).label('a'),
        func.avg(EmotionResult.sad).label('s'),
        func.avg(EmotionResult.fear).label('f'),
        func.avg(EmotionResult.surprise).label('sur')
    ).filter(EmotionResult.brand_id == brand_id).first()
    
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
        cast(func.coalesce(RawReview.published_date, RawReview.scraped_at), Date).label('d'),
        SentimentResult.label,
        func.count(SentimentResult.id)
    ).join(SentimentResult, RawReview.id == SentimentResult.review_id).filter(RawReview.brand_id == brand_id)\
    .group_by('d', SentimentResult.label).all()

    s_dict = {}
    for row in sentiments_by_date:
        d_str = row[0].strftime("%b %d") if row[0] else "Unknown"
        if d_str not in s_dict: s_dict[d_str] = {"date": d_str, "positive": 0, "neutral": 0, "negative": 0}
        s_dict[d_str][row[1]] = row[2]

    # Sort dictionary by date string isn't perfect, but limits to recent 7 easily
    sentimentData = list(s_dict.values())[-7:]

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
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand: raise HTTPException(404)

    # Distribution Pie
    dist_query = db.query(SentimentResult.label, func.count(SentimentResult.id)).filter(SentimentResult.brand_id == brand.id).group_by(SentimentResult.label).all()
    d_dict = {row[0]: row[1] for row in dist_query}
    tot = sum(d_dict.values())
    sentimentDistribution = []
    if tot > 0:
        sentimentDistribution = [
            {"name": "Positive", "value": round((d_dict.get('positive', 0)/tot)*100), "color": "#22c55e"},
            {"name": "Neutral", "value": round((d_dict.get('neutral', 0)/tot)*100), "color": "#9ca3af"},
            {"name": "Negative", "value": round((d_dict.get('negative', 0)/tot)*100), "color": "#ef4444"}
        ]

    # Polarity Chart
    polarity_query = db.query(
        cast(func.coalesce(RawReview.published_date, RawReview.scraped_at), Date).label('d'),
        func.avg(SentimentResult.score)
    ).join(SentimentResult, RawReview.id == SentimentResult.review_id).filter(RawReview.brand_id == brand_id)\
    .group_by('d').order_by('d').limit(15).all()

    polarityData = [{"date": row[0].strftime("%b %d") if row[0] else "", "score": round(row[1], 2)} for row in polarity_query]

    # Recent Reviews Table
    table_query = db.query(RawReview, SentimentResult).join(SentimentResult).filter(RawReview.brand_id == brand.id).order_by(RawReview.id.desc()).limit(25).all()
    reviews = []
    for r, s in table_query:
        reviews.append({
            "id": r.id,
            "source": r.source,
            "date": str(r.published_date.date() if r.published_date else r.scraped_at.date()),
            "text": r.text,
            "sentiment": s.label,
            "confidence": round(s.confidence * 100) if s.confidence else 0
        })

    return {
        "sentimentDistribution": sentimentDistribution,
        "polarityData": polarityData,
        "reviews": reviews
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

    return {"heatmapData": heatmap_obj}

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
            "chartData": [] # We could hydrate this with the exact rolling data, but empty array maintains stability
        })

    return results
