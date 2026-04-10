import pandas as pd

# Load CSVs
df_news = pd.read_csv("news_data.csv")
df_reddit = pd.read_csv("reddit_data.csv")
df_rss = pd.read_csv("rss_data.csv")
df_youtube = pd.read_csv("youtube_comments.csv")

# Normalize News
df_news_norm = pd.DataFrame({
    "source": "news",
    "title": df_news["title"],
    "content": df_news["content"].fillna(df_news["description"]),
    "author": df_news.get("author"),
    "published_at": df_news["published_at"],
    "url": df_news["url"],
    "likes": None
})

# Normalize Reddit
df_reddit_norm = pd.DataFrame({
    "source": "reddit",
    "title": df_reddit["title"],
    "content": df_reddit["comment"],
    "author": None,
    "published_at": df_reddit["comment_time"],
    "url": None,
    "likes": None
})

# Normalize RSS
df_rss_norm = pd.DataFrame({
    "source": "rss",
    "title": df_rss["title"],
    "content": df_rss["content"],
    "author": None,
    "published_at": df_rss["published_date"],
    "url": df_rss["url"],
    "likes": None
})

# Normalize YouTube
df_youtube_norm = pd.DataFrame({
    "source": "youtube",
    "title": df_youtube["video_id"],
    "content": df_youtube["comment"],
    "author": None,
    "published_at": df_youtube["timestamp"],
    "url": None,
    "likes": df_youtube["likes"]
})

# Combine
df_all = pd.concat([df_news_norm, df_reddit_norm, df_rss_norm, df_youtube_norm], ignore_index=True)

# Convert published_at to datetime
df_all["published_at"] = pd.to_datetime(df_all["published_at"], errors="coerce", utc=True)

# Save
df_all.to_csv("final_dataset.csv", index=False)

print(df_all.head())
print(df_all.tail())