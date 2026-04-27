import requests
import time
import urllib.parse

def scrape_reddit(brand_name, keywords, industry=None):
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AuraBot/1.0"
    }

    search_query = brand_name
    if industry and industry.lower() != 'other':
        search_query += f" {industry}"
        
    if keywords:
        search_query += " " + " OR ".join(keywords)

    search_url = f"https://old.reddit.com/search.json?q={urllib.parse.quote(search_query)}&limit=10"
    results = []

    try:
        response = requests.get(search_url, headers=headers, timeout=10)
        response.raise_for_status()
        data = response.json()
    except Exception as e:
        print("Reddit Search Error:", e)
        return []

    posts = data.get("data", {}).get("children", [])

    for post in posts:
        try:
            post_data = post.get("data", {})
            permalink = post_data.get("permalink", "")
            title = post_data.get("title", "")
            if not permalink:
                continue

            comments_url = "https://old.reddit.com" + permalink + ".json"
            time.sleep(1.5) # Respect rate limits
            
            c_resp = requests.get(comments_url, headers=headers, timeout=10)
            c_resp.raise_for_status()
            c_data = c_resp.json()

            comments = c_data[1].get("data", {}).get("children", [])
            for comment in comments:
                c_node = comment.get("data", {})
                text = c_node.get("body", "")
                
                # Combine title and text contextually if needed
                if text:
                    results.append({
                        "source": "reddit",
                        "text": text,
                        "author": c_node.get("author", "Unknown"),
                        "url": "https://reddit.com" + permalink,
                        "source_timestamp": str(c_node.get("created_utc", "")),
                        "external_id": c_node.get("name", "")
                    })
        except Exception as e:
            print("Reddit Post Processing Error:", e)

    return results
