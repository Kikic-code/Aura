import requests
import pandas as pd
import time

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
}

search_url = "https://old.reddit.com/search.json?q=nike&limit=10"

rows = []

try:
    response = requests.get(search_url, headers=headers, timeout=10)
    response.raise_for_status()
    data = response.json()
except Exception as e:
    print("Error fetching search data:", e)
    data = {}

posts = data.get("data", {}).get("children", [])

if not posts:
    print("No posts found. Reddit may be blocking or rate limiting.")

for post in posts:
    try:
        post_data = post.get("data", {})

        title = post_data.get("title", "")
        permalink = post_data.get("permalink", "")
        post_time = post_data.get("created_utc", None)

        if not permalink:
            continue

        comments_url = "https://old.reddit.com" + permalink + ".json"

        try:
            comments_response = requests.get(comments_url, headers=headers, timeout=10)
            comments_response.raise_for_status()
            comments_json = comments_response.json()
        except Exception as e:
            print("Error fetching comments:", e)
            continue

        comments = comments_json[1].get("data", {}).get("children", [])

        for comment in comments:
            comment_data = comment.get("data", {})

            comment_text = comment_data.get("body", "")
            comment_time = comment_data.get("created_utc", None)

            if comment_text:
                rows.append({
                    "title": title,
                    "comment": comment_text,
                    "post_time": post_time,
                    "comment_time": comment_time
                })

        time.sleep(2)

    except Exception as e:
        print("Error processing post:", e)
        continue

df = pd.DataFrame(rows)

if not df.empty:
    df["post_time"] = pd.to_datetime(df["post_time"], unit="s", errors="coerce")
    df["comment_time"] = pd.to_datetime(df["comment_time"], unit="s", errors="coerce")

    df.to_csv("reddit_data.csv", index=False)
    print(df.head())
else:
    print("No data collected. Try again after some time or reduce request frequency.")