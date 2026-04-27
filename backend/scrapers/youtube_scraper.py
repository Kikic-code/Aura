import requests
import os

def scrape_youtube(brand_name, keywords, industry=None):
    api_key = os.getenv("YOUTUBE_API_KEY")
    if not api_key:
        print("Missing YOUTUBE_API_KEY")
        return []

    # Build search query dynamically with disambiguation
    search_query = brand_name
    if industry and industry.lower() != 'other':
        search_query += f" {industry}"
        
    if keywords:
        search_query += " " + " OR ".join(keywords)

    search_url = "https://www.googleapis.com/youtube/v3/search"
    params = {
        "part": "snippet",
        "q": search_query,
        "type": "video",
        "maxResults": 5,
        "key": api_key
    }

    try:
        response = requests.get(search_url, params=params, timeout=10)
        data = response.json()
    except Exception as e:
        print("YouTube Search Error:", e)
        return []

    video_ids = [item["id"]["videoId"] for item in data.get("items", []) if "videoId" in item.get("id", {})]

    all_comments = []
    comment_url = "https://www.googleapis.com/youtube/v3/commentThreads"

    for video_id in video_ids:
        c_params = {
            "part": "snippet",
            "videoId": video_id,
            "maxResults": 50,
            "key": api_key
        }

        try:
            c_resp = requests.get(comment_url, params=c_params, timeout=10)
            c_data = c_resp.json()

            for item in c_data.get("items", []):
                snippet = item["snippet"]["topLevelComment"]["snippet"]
                all_comments.append({
                    "source": "youtube",
                    "text": snippet.get("textDisplay", ""),
                    "author": snippet.get("authorDisplayName", "Unknown"),
                    "url": f"https://www.youtube.com/watch?v={video_id}",
                    "source_timestamp": snippet.get("publishedAt", ""),
                    "external_id": item["snippet"]["topLevelComment"]["id"]
                })
        except Exception as e:
            print("YouTube Comment Fetch Error:", e)

    return all_comments
