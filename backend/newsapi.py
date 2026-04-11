import requests
from bs4 import BeautifulSoup
import pandas as pd
import os
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("NEWS_API_KEY")

url = "https://newsapi.org/v2/everything"

params = {
    "q": "Nike",
    "language": "en",
    "pageSize": 5,
    "apiKey": api_key
}

response = requests.get(url, params=params)
data = response.json()

articles_data = []

for article in data["articles"]:
    article_url = article["url"]

    try:
        page = requests.get(article_url, timeout=5)
        soup = BeautifulSoup(page.content, "html.parser")

        paragraphs = soup.find_all("p")
        full_text = " ".join([p.get_text() for p in paragraphs])

    except:
        full_text = ""

    articles_data.append({
        "source": article["source"]["name"],
        "title": article["title"],
        "description": article["description"],
        "content": full_text,
        "published_at": article["publishedAt"],
        "url": article_url
    })

df_news = pd.DataFrame(articles_data)
df_news.to_csv("news_data.csv", index=False)

print(df_news.head())