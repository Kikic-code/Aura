import time
from sqlalchemy.orm import Session
from database import SessionLocal
from models import Brand, RawReview, SentimentResult, EmotionResult, AspectResult, Alert, AiSuggestion
from sqlalchemy import func
from nlp.preprocessor import clean_review_text
from nlp.absa_model import extract_aspects
from nlp.groq_client import analyze_reviews_batch, lexicon_emotion, vader_sentiment
from nlp.nlp_pipeline import run_trend_analysis
from nlp.ai_suggestion import generate_brand_health_strategy

# Global set to track currently processing brand IDs and prevent double-processing
active_workers: set = set()
is_shutting_down: bool = False

def _do_work(brand_id: int):
    # Open a new local DB session for background processing
    db: Session = SessionLocal()
    try:
        brand = db.query(Brand).filter(Brand.id == brand_id).first()
        if not brand:
            print(f"Worker Error: Brand {brand_id} not found.")
            return

        aspect_keywords = brand.aspects or []
        
        # Get unprocessed reviews for this brand
        unprocessed = db.query(RawReview).filter(
            RawReview.brand_id == brand_id,
            RawReview.sentiment_processed == False
        ).order_by(RawReview.id.asc()).all()

        if not unprocessed:
            print(f"No unprocessed rows found for {brand.name}.")
            # Even if no rows, running trend analysis is still good to ensure state is fresh
            run_trend_analysis(brand, db)
            return

        print(f"Worker starting for {brand.name}: {len(unprocessed)} rows pending...")

        BATCH_SIZE = 10
        count = 0
        for i in range(0, len(unprocessed), BATCH_SIZE):
            if is_shutting_down:
                print(f"Worker safely pausing for {brand.name} due to server shutdown.")
                break

            batch = unprocessed[i:i+BATCH_SIZE]
            cleaned_pairs = []
            batch_inputs = []

            for review in batch:
                cleaned_text = clean_review_text(review.text)
                if cleaned_text:
                    cleaned_pairs.append((review, cleaned_text))
                    batch_inputs.append({"id": review.id, "text": cleaned_text})
                else:
                    review.sentiment_processed = True
                    count += 1

            batch_results = analyze_reviews_batch(batch_inputs, aspect_keywords) if batch_inputs else {}

            for review, cleaned_text in cleaned_pairs:
                try:
                    item_res = batch_results.get(review.id)
                    if item_res:
                        sent_data = item_res["sentiment"]
                        emo_data = item_res["emotions"]
                        absa_data = item_res["aspects"]
                    else:
                        sent_data = vader_sentiment(cleaned_text)
                        emo_data = lexicon_emotion(cleaned_text)
                        absa_data = extract_aspects(cleaned_text, aspect_keywords, use_llm=False) if aspect_keywords else []

                    db.add(SentimentResult(
                        review_id=review.id,
                        brand_id=brand.id,
                        label=sent_data["label"],
                        score=sent_data["score"],
                        confidence=sent_data["confidence"]
                    ))

                    db.add(EmotionResult(
                        review_id=review.id,
                        brand_id=brand.id,
                        happy=emo_data["happy"],
                        angry=emo_data["angry"],
                        sad=emo_data["sad"],
                        fear=emo_data["fear"],
                        surprise=emo_data["surprise"]
                    ))

                    for item in absa_data:
                        db.add(AspectResult(
                            review_id=review.id,
                            brand_id=brand.id,
                            aspect=item["aspect"],
                            sentiment_label=item["sentiment_label"],
                            sentiment_score=item["sentiment_score"]
                        ))

                    review.sentiment_processed = True
                except Exception as item_err:
                    print(f"Skipping review {review.id} due to processing error: {item_err}")

                count += 1

            # Commit the batch so the progress bar sees updates
            db.commit()
            print(f"  Processed batch of {len(batch)}... ({count}/{len(unprocessed)})")
            if i + BATCH_SIZE < len(unprocessed):
                time.sleep(0.5)
            
        print(f"Worker finished processing rows for {brand.name}. Running trend analysis...")
        run_trend_analysis(brand, db)

        # Build Brand Brief across all streams for generating strategy (Stage 4)
        generate_brand_health_report(brand, db)
        
    except Exception as e:
        print(f"Worker Exception for brand {brand_id}: {e}")
        db.rollback()
    finally:
        db.close()


def run_ai_worker(brand_id: int):
    if brand_id in active_workers:
        print(f"Worker already running for brand {brand_id}, skipping.")
        return
        
    active_workers.add(brand_id)
    try:
        _do_work(brand_id)
    finally:
        active_workers.discard(brand_id)


def generate_brand_health_report(brand: Brand, db: Session):
    # Retrieve all unresolved alerts
    latest_alerts = db.query(Alert).filter(
        Alert.brand_id == brand.id,
        Alert.resolved == False
    ).all()
    
    # We only generate strategy if there are unresolved alerts
    alerts_needing_strategy = []
    for alert in latest_alerts:
        existing = db.query(AiSuggestion).filter(AiSuggestion.alert_id == alert.id).first()
        if not existing:
            alerts_needing_strategy.append(alert)
            
    if not alerts_needing_strategy:
        return
        
    # Build aggregate data for the brand brief
    total_mentions = db.query(RawReview).filter(
        RawReview.brand_id == brand.id, 
        RawReview.sentiment_processed == True
    ).count()
    
    # Sentiments by source
    source_stats = {}
    source_query = db.query(
        RawReview.source,
        SentimentResult.label,
        func.count(SentimentResult.id)
    ).join(
        SentimentResult, RawReview.id == SentimentResult.review_id
    ).filter(
        RawReview.brand_id == brand.id
    ).group_by(RawReview.source, SentimentResult.label).all()
    
    for source, label, count in source_query:
        if source not in source_stats:
            source_stats[source] = {"positive": 0, "neutral": 0, "negative": 0}
        source_stats[source][label] = count
        
    # Top emotions
    emotions = db.query(
        func.avg(EmotionResult.happy).label("happy"),
        func.avg(EmotionResult.angry).label("angry"),
        func.avg(EmotionResult.sad).label("sad"),
        func.avg(EmotionResult.fear).label("fear"),
        func.avg(EmotionResult.surprise).label("surprise")
    ).filter(EmotionResult.brand_id == brand.id).first()
    
    top_emotions = []
    if emotions:
        emotion_map = {
            "Happy": emotions.happy or 0,
            "Angry": emotions.angry or 0,
            "Sad": emotions.sad or 0,
            "Fear": emotions.fear or 0,
            "Surprise": emotions.surprise or 0
        }
        top_emotions = sorted(emotion_map, key=emotion_map.get, reverse=True)[:2]
        
    # Top aspects
    aspects = db.query(
        AspectResult.aspect,
        func.avg(AspectResult.sentiment_score).label("score")
    ).filter(AspectResult.brand_id == brand.id).group_by(AspectResult.aspect).all()
    
    top_aspects = {a[0].capitalize(): round(a[1], 2) for a in aspects if a[0]}
    
    brand_brief = {
        "total_mentions": total_mentions,
        "by_source": source_stats,
        "top_emotions": top_emotions,
        "top_aspects": top_aspects
    }
    
    print(f"Deploying AI Strategy model for {len(alerts_needing_strategy)} alert(s)...")
    strategy_text = generate_brand_health_strategy(brand.name, brand_brief)
    
    for alert in alerts_needing_strategy:
        ai_entry = AiSuggestion(
            alert_id=alert.id,
            suggestion_text=strategy_text
        )
        db.add(ai_entry)
        
    db.commit()
