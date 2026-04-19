from sqlalchemy.orm import Session
from models import Brand, RawReview, SentimentResult, EmotionResult, AspectResult, Alert, AiSuggestion
from nlp.preprocessor import clean_review_text
from nlp.sentiment_model import analyze_sentiment
from nlp.emotion_model import analyze_emotion
from nlp.absa_model import extract_aspects
from nlp.trend_detector import detect_spikes
from nlp.alert_engine import generate_alerts
from nlp.ai_suggestion import generate_response_suggestions

MIXED_SOURCES = ("youtube", "rss", "reddit", "news")
REVIEWS_PER_SOURCE = 10


def select_reviews_for_enabled_sources(brand_id: int, enabled_sources, db: Session, per_source: int = REVIEWS_PER_SOURCE):
    """
    Select unprocessed reviews with per-source quotas (latest N each) so model input
    is always a source mixture across user-enabled sources.
    """
    selected_reviews = []
    for source in enabled_sources:
        rows = db.query(RawReview).outerjoin(
            SentimentResult, RawReview.id == SentimentResult.review_id
        ).filter(
            RawReview.brand_id == brand_id,
            SentimentResult.id == None,
            RawReview.source.ilike(source)
        ).order_by(RawReview.id.desc()).limit(per_source).all()
        selected_reviews.extend(rows)

    # Keep order deterministic: newest first across combined pool.
    selected_reviews.sort(key=lambda r: r.id, reverse=True)
    return selected_reviews


def process_reviews_for_brand(brand_id: int, db: Session):
    brand = db.query(Brand).filter(Brand.id == brand_id).first()
    if not brand:
        return False

    aspect_keywords = brand.aspects or []
    
    enabled_sources_cfg = brand.data_sources or {}
    enabled_sources = [source for source in MIXED_SOURCES if enabled_sources_cfg.get(source)]
    if not enabled_sources:
        enabled_sources = list(MIXED_SOURCES)

    # Latest N unprocessed reviews from each selected source.
    unprocessed_reviews = select_reviews_for_enabled_sources(
        brand_id=brand_id,
        enabled_sources=enabled_sources,
        db=db,
        per_source=REVIEWS_PER_SOURCE
    )
    
    if not unprocessed_reviews:
        print(f"No new reviews to process for ML queue on {brand.name}.")
        run_trend_analysis(brand, db)
        return True
        
    print(f"Starting NLP Model Matrix on {len(unprocessed_reviews)} data nodes...")
    
    for review in unprocessed_reviews:
        cleaned_text = clean_review_text(review.text)
        if not cleaned_text:
            continue
            
        # Model 1: Remote RoBERTa Sentiment
        sent_data = analyze_sentiment(cleaned_text)
        sentiment_entry = SentimentResult(
            review_id=review.id,
            brand_id=brand.id,
            label=sent_data["label"],
            score=sent_data["score"],
            confidence=sent_data["confidence"]
        )
        db.add(sentiment_entry)
        
        # Model 2: Remote BERT Emotion Output
        emo_data = analyze_emotion(cleaned_text)
        emotion_entry = EmotionResult(
            review_id=review.id,
            brand_id=brand.id,
            happy=emo_data["happy"],
            angry=emo_data["angry"],
            sad=emo_data["sad"],
            fear=emo_data["fear"],
            surprise=emo_data["surprise"]
        )
        db.add(emotion_entry)
        
        # Model 3: ABSA Target Extraction
        if aspect_keywords:
            absa_data = extract_aspects(cleaned_text, aspect_keywords)
            for item in absa_data:
                aspect_entry = AspectResult(
                    review_id=review.id,
                    brand_id=brand.id,
                    aspect=item["aspect"],
                    sentiment_label=item["sentiment_label"],
                    sentiment_score=item["sentiment_score"]
                )
                db.add(aspect_entry)
                
    db.commit()
    print("Database synchronization sequence completed.")
    
    run_trend_analysis(brand, db)
    return True

def run_trend_analysis(brand: Brand, db: Session):
    print(f"Initiating Model 4: Statistical Volatility Scan for {brand.name}...")
    
    all_sentiments = db.query(SentimentResult, RawReview).join(
        RawReview, SentimentResult.review_id == RawReview.id
    ).filter(SentimentResult.brand_id == brand.id).all()
    
    if not all_sentiments:
        return
        
    formatted_data = []
    for sent, rev in all_sentiments:
        target_date = rev.published_date or rev.scraped_at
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
        
        # Model 5: Crisis-Action Generative AI
        latest_alerts = db.query(Alert).filter(
            Alert.brand_id == brand.id,
            Alert.resolved == False
        ).order_by(Alert.triggered_at.desc()).limit(len(spikes)).all()
        
        for alert in latest_alerts:
            # Prevent hallucinated loop generation on multiple boots
            existing_suggestion = db.query(AiSuggestion).filter(AiSuggestion.alert_id == alert.id).first()
            if not existing_suggestion:
                print("Deploying Model 5: Compiling AI Response Playbook over REST API...")
                
                raw_complaints = brand.aspects[:3] if brand.aspects else []
                tactics = generate_response_suggestions(brand.name, alert.description, raw_complaints)
                
                ai_entry = AiSuggestion(
                    alert_id=alert.id,
                    suggestion_text=tactics
                )
                db.add(ai_entry)
                
        db.commit()
