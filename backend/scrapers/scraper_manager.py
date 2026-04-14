from sqlalchemy.orm import Session
from scrapers.youtube_scraper import scrape_youtube
from scrapers.reddit_scraper import scrape_reddit
from scrapers.news_scraper import scrape_news
from scrapers.rss_scraper import scrape_rss
from models import Brand, RawReview

def run_collection(brand_id: int, db: Session):
    brand = db.query(Brand).filter(Brand.id == brand_id).first()
    if not brand:
        print("Brand not found for collection task")
        return False
        
    print(f"Starting Data Gathering for Brand: {brand.name}")
    name = brand.name
    keywords = brand.keywords or []
    sources = brand.data_sources or {}

    raw_results = []

    # Conditionally execute only the enabled sources
    if sources.get("youtube"):
        print("  -> Scraping YouTube...")
        raw_results.extend(scrape_youtube(name, keywords))
        
    if sources.get("reddit"):
        print("  -> Scraping Reddit...")
        raw_results.extend(scrape_reddit(name, keywords))
        
    if sources.get("news"):
        print("  -> Scraping NewsAPI...")
        raw_results.extend(scrape_news(name, keywords))
        
    if sources.get("rss"):
        print("  -> Scraping RSS...")
        raw_results.extend(scrape_rss(name, keywords))

    print(f"Collected {len(raw_results)} total items. Committing to Postgres...")

    for item in raw_results:
        db_review = RawReview(
            brand_id=brand.id,
            source=item["source"],
            text=item["text"][:10000], # Secure boundary for overly long scraped text
            author=item["author"],
            url=item["url"]
        )
        db.add(db_review)

    db.commit()
    print("Database sync completed.")
    return True
