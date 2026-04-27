import requests
from bs4 import BeautifulSoup
import os

def scrape_news(brand_name, keywords, industry=None):
    api_key = os.getenv("NEWS_API_KEY")
    if not api_key:
        print("Missing NEWS_API_KEY")
        return []

    search_query = brand_name
    if industry and industry.lower() != 'other':
        search_query += f" {industry}"
        
    if keywords:
        search_query += " " + " OR ".join(keywords)

    url = "https://newsapi.org/v2/everything"
    params = {
        "q": search_query,
        "language": "en",
        "pageSize": 5,
        "apiKey": api_key
    }
    
    results = []

    try:
        response = requests.get(url, params=params, timeout=10)
        data = response.json()
    except Exception as e:
        print("NewsAPI Search Error:", e)
        return []

    for article in data.get("articles", []):
        article_url = article.get("url")
        full_text = ""

        try:
            page = requests.get(article_url, timeout=5)
            soup = BeautifulSoup(page.content, "html.parser")
            paragraphs = soup.find_all("p")
            full_text = " ".join([p.get_text() for p in paragraphs])
        except Exception:
            full_text = article.get("content") or article.get("description", "")

        results.append({
            "source": "news",
            "text": full_text[:4000],
            "author": article.get("source", {}).get("name", "Unknown"),
            "url": article_url,
            "source_timestamp": article.get("publishedAt", ""),
            "external_id": article_url or ""
        })

    return results
