from sqlalchemy.orm import Session
from scrapers.youtube_scraper import scrape_youtube
from scrapers.reddit_scraper import scrape_reddit
from scrapers.news_scraper import scrape_news
from scrapers.rss_scraper import scrape_rss
from nlp.nlp_pipeline import process_reviews_for_brand
from models import Brand, RawReview
from dateutil import parser as date_parser
from datetime import datetime, timezone

def parse_published_date(date_str):
    now = datetime.now(timezone.utc)
    if not date_str:
        return now
    try:
        if date_str.replace('.', '', 1).isdigit():
            return datetime.fromtimestamp(float(date_str), timezone.utc)
        parsed = date_parser.parse(date_str)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed
    except Exception as e:
        print(f"Date Parse Error: {e}")
        return now

def run_collection(brand_id: int, db: Session):
    brand = db.query(Brand).filter(Brand.id == brand_id).first()
    if not brand:
        print("Brand not found for collection task")
        return False
        
    print(f"Starting Data Gathering for Brand: {brand.name}")
    name = brand.name
    industry = brand.industry or ""
    keywords = brand.keywords or []
    sources = brand.data_sources or {}

    raw_results = []

    # Conditionally execute only the enabled sources
    if sources.get("youtube"):
        print("  -> Scraping YouTube...")
        raw_results.extend(scrape_youtube(name, keywords, industry))
        
    if sources.get("reddit"):
        print("  -> Scraping Reddit...")
        raw_results.extend(scrape_reddit(name, keywords, industry))
        
    if sources.get("news"):
        print("  -> Scraping NewsAPI...")
        raw_results.extend(scrape_news(name, keywords, industry))
        
    if sources.get("rss"):
        print("  -> Scraping RSS...")
        raw_results.extend(scrape_rss(name, keywords, industry))

    print(f"Collected {len(raw_results)} total items. Committing to Postgres...")

    for item in raw_results:
        db_review = RawReview(
            brand_id=brand.id,
            source=item["source"],
            text=item["text"][:10000], # Secure boundary for overly long scraped text
            author=item["author"],
            url=item["url"],
            published_date=parse_published_date(item.get("published_date"))
        )
        db.add(db_review)

    db.commit()
    print("Database sync completed.")
    
    # Trigger the Deep Learning pipeline instantly on the new data
    print("Handing off to NLP Orchestrator...")
    process_reviews_for_brand(brand.id, db)
    
    return True
