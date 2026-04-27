from sqlalchemy.orm import Session
from models import Brand, RawReview, SentimentResult, EmotionResult, AspectResult, Alert, AiSuggestion
from nlp.trend_detector import detect_spikes
from nlp.alert_engine import generate_alerts

def run_trend_analysis(brand: Brand, db: Session):
    print(f"Initiating Model 4: Statistical Volatility Scan for {brand.name}...")
    
    all_sentiments = db.query(SentimentResult, RawReview).join(
        RawReview, SentimentResult.review_id == RawReview.id
    ).filter(SentimentResult.brand_id == brand.id).all()
    
    if not all_sentiments:
        return
        
    formatted_data = []
    for sent, rev in all_sentiments:
        target_date = rev.source_timestamp or rev.discovered_at
        if target_date:
            formatted_data.append({
                "date": str(target_date.date()),
                "label": (sent.label or "").strip().lower()
            })
            
    # Trend Analysis
    spikes = detect_spikes(formatted_data)
    
    if spikes:
        print(f"Trigger! Detected {len(spikes)} sentiment volatility spikes. Logging Alerts...")
        generate_alerts(brand.id, spikes, db)
        # Note: Model 5 AI Strategy is now handled asynchronously in worker.py

