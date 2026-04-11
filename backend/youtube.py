import requests
import pandas as pd
import os
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("YOUTUBE_API_KEY")

search_url = "https://www.googleapis.com/youtube/v3/search"

params = {
    "part": "snippet",
    "q": "Nike review",
    "type": "video",
    "maxResults": 5,
    "key": api_key
}

response = requests.get(search_url, params=params)
data = response.json()

video_ids = []

for item in data["items"]:
    video_ids.append(item["id"]["videoId"])

all_comments = []

for video_id in video_ids:
    comment_url = "https://www.googleapis.com/youtube/v3/commentThreads"

    params = {
        "part": "snippet",
        "videoId": video_id,
        "maxResults": 50,
        "key": api_key
    }

    response = requests.get(comment_url, params=params)
    data = response.json()

    for item in data.get("items", []):
        snippet = item["snippet"]["topLevelComment"]["snippet"]

        comment_data = {
            "video_id": video_id,
            "comment": snippet["textDisplay"],
            "timestamp": snippet["publishedAt"],
            "likes": snippet["likeCount"]
        }

        all_comments.append(comment_data)

df = pd.DataFrame(all_comments)
df.to_csv("youtube_comments.csv", index=False)

print(df.head())