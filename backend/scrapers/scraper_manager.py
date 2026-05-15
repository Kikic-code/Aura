from sqlalchemy.orm import Session
from scrapers.youtube_scraper import scrape_youtube
from scrapers.reddit_scraper import scrape_reddit
from scrapers.news_scraper import scrape_news
from scrapers.rss_scraper import scrape_rss
from models import Brand, RawReview
from dateutil import parser as date_parser
from datetime import datetime, timezone
import hashlib


def parse_source_timestamp(date_str):
    if not date_str:
        return None
    try:
        raw = str(date_str).strip()
        if raw.replace(".", "", 1).isdigit():
            return datetime.fromtimestamp(float(raw), timezone.utc)
        parsed = date_parser.parse(raw)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed
    except Exception as e:
        print(f"Timestamp Parse Error: {e}")
        return None


def safe_text(value, max_len):
    if value is None:
        return None
    text = str(value).strip()
    return text[:max_len] if len(text) > max_len else text


def normalize_external_id(value):
    if value is None:
        return None
    external_id = str(value).strip()
    if not external_id:
        return None
    if len(external_id) <= 512:
        return external_id
    digest = hashlib.sha256(external_id.encode('utf-8')).hexdigest()
    return f"hash:{digest}"


def run_scrape_only(brand_id: int, db: Session):
    brand = db.query(Brand).filter(Brand.id == brand_id).first()
    if not brand:
        print("Brand not found for collection task")
        return 0

    print(f"Starting Data Gathering for Brand: {brand.name}")
    name = brand.name
    industry = brand.industry or ""
    keywords = brand.keywords or []
    sources = brand.data_sources or {}

    raw_results = []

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

    print(f"Collected {len(raw_results)} total items. Checking for duplicates...")

    inserted = 0
    for item in raw_results:
        ext_id = normalize_external_id(item.get("external_id"))

        if ext_id:
            existing = db.query(RawReview).filter(
                RawReview.brand_id == brand_id,
                RawReview.external_id == ext_id
            ).first()
            if existing:
                continue

        src_ts = parse_source_timestamp(item.get("source_timestamp"))

        db_review = RawReview(
            brand_id=brand_id,
            source=safe_text(item.get("source"), 100),
            external_id=ext_id,
            text=safe_text(item.get("text"), 10000) or "",
            author=safe_text(item.get("author"), 255),
            url=safe_text(item.get("url"), 1024),
            source_timestamp=src_ts,
            sentiment_processed=False
        )
        db.add(db_review)
        inserted += 1

    db.commit()
    print(f"Database sync completed. {inserted} new rows inserted (duplicates skipped).")
    return inserted
