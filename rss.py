import feedparser
import pandas as pd
import re

rss_urls = [
    "https://news.google.com/rss/search?q=Nike",
    "https://medium.com/feed/tag/nike"
]

def clean_text(text):
    text = re.sub(r"<.*?>", "", text)
    text = re.sub(r"http\S+", "", text)
    text = re.sub(r"[^a-zA-Z0-9\s]", "", text)
    return text.lower()

data = []

for url in rss_urls:
    feed = feedparser.parse(url)

    for entry in feed.entries:
        content = ""

        if "summary" in entry:
            content = entry.summary
        elif "content" in entry:
            content = entry.content[0].value

        content = clean_text(content)

        data.append({
            "title": entry.get("title"),
            "url": entry.get("link"),
            "published_date": entry.get("published"),
            "content": content,
            "source": feed.feed.get("title")
        })

df = pd.DataFrame(data)
df.to_csv("rss_data.csv", index=False)

print(df.head())