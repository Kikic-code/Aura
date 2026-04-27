import feedparser
import re
import urllib.parse

def clean_text(text):
    text = str(text)
    text = re.sub(r"<.*?>", "", text)
    text = re.sub(r"http\S+", "", text)
    text = re.sub(r"[^a-zA-Z0-9\s]", "", text)
    return text.strip()

def scrape_rss(brand_name, keywords, industry=None):
    search_query = brand_name
    if industry and industry.lower() != 'other':
        search_query += f" {industry}"
        
    if keywords:
        search_query += " " + " OR ".join(keywords)

    encoded_query = urllib.parse.quote(search_query)

    rss_urls = [
        f"https://news.google.com/rss/search?q={encoded_query}",
        f"https://medium.com/feed/tag/{urllib.parse.quote(brand_name.lower())}"
    ]

    results = []

    for url in rss_urls:
        try:
            feed = feedparser.parse(url)
            for entry in feed.entries[:10]:
                content = ""
                if "summary" in entry:
                    content = entry.summary
                elif "content" in entry:
                    content = entry.content[0].value

                content = clean_text(content)

                if content:
                    results.append({
                        "source": "rss",
                        "text": content,
                        "author": feed.feed.get("title", "Unknown"),
                        "url": entry.get("link", ""),
                        "source_timestamp": entry.get("published", ""),
                        "external_id": entry.get("id") or entry.get("link", "")
                    })
        except Exception as e:
            print(f"RSS Parsing Error on {url}:", e)

    return results
