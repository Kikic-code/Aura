import os
import re
import requests

TAVILY_SEARCH_URL = "https://api.tavily.com/search"


def _extract_subreddit(url: str) -> str:
    match = re.search(r"reddit\.com/(r/[^/]+)", url or "", re.IGNORECASE)
    return match.group(1) if match else "Reddit"


def scrape_reddit(brand_name, keywords, industry=None):
    api_key = os.getenv("TAVILY_API_KEY") or os.getenv("TVLY_API_KEY")
    if not api_key:
        print("Missing TAVILY_API_KEY / TVLY_API_KEY for Reddit search.")
        return []

    query_parts = [brand_name]
    if industry and industry.lower() != "other":
        query_parts.append(industry)
    if keywords:
        query_parts.append(" OR ".join(keywords))

    search_query = " ".join(part for part in query_parts if part)

    payload = {
        "api_key": api_key,
        "query": search_query,
        "search_depth": "advanced",
        "max_results": 15,
        "include_domains": ["reddit.com"],
    }

    try:
        response = requests.post(TAVILY_SEARCH_URL, json=payload, timeout=20)
        response.raise_for_status()
        data = response.json()
    except Exception as e:
        print("Reddit Tavily Search Error:", e)
        return []

    results = []
    for item in data.get("results", []):
        url = (item.get("url") or "").strip()
        title = (item.get("title") or "").strip()
        content = (item.get("content") or "").strip()
        text = f"{title}\n{content}".strip() if title and content else (content or title)
        if not text:
            continue

        results.append({
            "source": "reddit",
            "text": text,
            "author": _extract_subreddit(url),
            "url": url,
            "source_timestamp": item.get("published_date") or "",
            "external_id": url,
        })

    return results
