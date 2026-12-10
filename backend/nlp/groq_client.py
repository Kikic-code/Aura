import json
import os
import re
import time
from typing import Any, Dict, List, Optional

import requests
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"
DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b"

_vader = SentimentIntensityAnalyzer()

_EMOTION_KEYWORDS = {
    "happy": ("love", "great", "awesome", "amazing", "happy", "best", "good", "excellent", "fantastic", "glad", "enjoy"),
    "angry": ("hate", "worst", "terrible", "awful", "angry", "furious", "scam", "trash", "garbage", "annoying", "sucks"),
    "sad": ("sad", "disappointed", "unhappy", "miss", "poor", "unfortunate", "regret", "broken", "useless"),
    "fear": ("scared", "afraid", "worried", "risk", "danger", "unsafe", "concern", "crash", "hack", "privacy"),
    "surprise": ("wow", "shocked", "unexpected", "surprised", "unbelievable", "crazy", "suddenly", "omg"),
}


def _clamp(value: Any, low: float, high: float, default: float = 0.0) -> float:
    try:
        num = float(value)
    except (TypeError, ValueError):
        return default
    return max(low, min(high, num))


def _normalize_sentiment(label: Any, score: Any, confidence: Any) -> Dict[str, Any]:
    norm_label = str(label or "neutral").strip().lower()
    if norm_label not in ("positive", "neutral", "negative"):
        norm_label = "neutral"

    norm_conf = round(_clamp(confidence, 0.0, 1.0, 0.5), 4)
    norm_score = round(_clamp(score, -1.0, 1.0, 0.0), 4)

    if norm_label == "positive" and norm_score <= 0:
        norm_score = norm_conf if norm_conf > 0 else 0.5
    elif norm_label == "negative" and norm_score >= 0:
        norm_score = -(norm_conf if norm_conf > 0 else 0.5)
    elif norm_label == "neutral":
        norm_score = 0.0

    return {"label": norm_label, "score": norm_score, "confidence": norm_conf}


def _normalize_emotions(raw: Any) -> Dict[str, float]:
    data = raw if isinstance(raw, dict) else {}
    return {
        key: round(_clamp(data.get(key), 0.0, 1.0, 0.0), 4)
        for key in ("happy", "angry", "sad", "fear", "surprise")
    }


def vader_sentiment(text: str) -> Dict[str, Any]:
    """Local VADER fallback returning label, signed score [-1..1], and confidence [0..1]."""
    if not text or not text.strip():
        return {"label": "neutral", "score": 0.0, "confidence": 0.0}
    scores = _vader.polarity_scores(text)
    compound = float(scores["compound"])
    if compound >= 0.05:
        label = "positive"
    elif compound <= -0.05:
        label = "negative"
    else:
        label = "neutral"
    confidence = round(max(abs(compound), float(scores.get("neu", 0.5) if label == "neutral" else abs(compound))), 4)
    return {"label": label, "score": round(compound, 4), "confidence": min(1.0, confidence)}


def lexicon_emotion(text: str) -> Dict[str, float]:
    """Lightweight local emotion heuristic fallback when Groq is unavailable."""
    base = {"happy": 0.0, "angry": 0.0, "sad": 0.0, "fear": 0.0, "surprise": 0.0}
    if not text or not text.strip():
        return base
    lowered = text.lower()
    tokens = set(re.findall(r"[a-z]+", lowered))
    for emotion, words in _EMOTION_KEYWORDS.items():
        hits = sum(1 for w in words if w in tokens)
        if hits:
            base[emotion] = min(1.0, 0.35 + 0.2 * hits)
    compound = _vader.polarity_scores(text)["compound"]
    if compound >= 0.25:
        base["happy"] = max(base["happy"], round(min(1.0, compound), 4))
    elif compound <= -0.25:
        base["angry"] = max(base["angry"], round(min(1.0, abs(compound) * 0.7), 4))
        base["sad"] = max(base["sad"], round(min(1.0, abs(compound) * 0.4), 4))
    return base


def _extract_json_text(content: str) -> str:
    cleaned = content.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    return cleaned.strip()


def groq_chat(
    messages: List[Dict[str, str]],
    *,
    max_tokens: int = 512,
    temperature: float = 0.2,
    json_mode: bool = False,
    model: Optional[str] = None,
    max_retries: int = 3,
) -> Optional[str]:
    """Send a chat completion request to Groq with rate-limit retry handling."""
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        print("Missing GROQ_API_KEY for Groq inference.")
        return None

    payload: Dict[str, Any] = {
        "model": model or os.getenv("GROQ_MODEL", DEFAULT_GROQ_MODEL),
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature,
    }
    if json_mode:
        payload["response_format"] = {"type": "json_object"}

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    for attempt in range(max_retries):
        try:
            resp = requests.post(GROQ_CHAT_URL, headers=headers, json=payload, timeout=30)
            if resp.status_code == 429 or resp.status_code >= 500:
                retry_after = resp.headers.get("retry-after")
                wait_s = float(retry_after) if retry_after and retry_after.replace(".", "", 1).isdigit() else (2 ** attempt) * 1.5
                if attempt < max_retries - 1:
                    print(f"Groq API status {resp.status_code}, retrying in {wait_s:.1f}s...")
                    time.sleep(min(wait_s, 15.0))
                    continue
                print(f"Groq API error {resp.status_code}: {resp.text[:200]}")
                return None

            if 400 <= resp.status_code < 500 and resp.status_code != 429:
                print(f"Groq API client error {resp.status_code}: {resp.text[:250]}")
                return None

            resp.raise_for_status()
            data = resp.json()
            choices = data.get("choices") or []
            if not choices:
                return None
            return choices[0].get("message", {}).get("content")
        except Exception as e:
            if attempt < max_retries - 1:
                time.sleep(2 ** attempt)
            else:
                print(f"Groq API request failed: {e}")
                return None
    return None


def groq_json(
    messages: List[Dict[str, str]],
    *,
    max_tokens: int = 1200,
    temperature: float = 0.0,
    model: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    """Request a structured JSON object from Groq and parse it safely."""
    raw = groq_chat(
        messages,
        max_tokens=max_tokens,
        temperature=temperature,
        json_mode=True,
        model=model,
    )
    if not raw:
        return None
    try:
        parsed = json.loads(_extract_json_text(raw))
        return parsed if isinstance(parsed, dict) else None
    except Exception as e:
        print(f"Groq JSON parse error: {e}")
        return None


def analyze_reviews_batch(
    reviews: List[Dict[str, Any]],
    aspect_keywords: List[str],
) -> Dict[int, Dict[str, Any]]:
    """
    Analyze a batch of reviews in a single Groq JSON call.
    Each item in `reviews` must have {"id": int, "text": str}.
    Returns a mapping: review_id -> {"sentiment": ..., "emotions": ..., "aspects": [...]}.
    """
    if not reviews:
        return {}

    compact_reviews = [
        {"id": r["id"], "text": str(r["text"])[:450]}
        for r in reviews
    ]
    aspects_list = [str(a).strip().lower() for a in (aspect_keywords or []) if str(a).strip()]

    system_prompt = (
        "You are an NLP analyzer. Return ONLY valid JSON with key 'results' mapping to a list. "
        "For each input review, output an object with:\n"
        "- 'id': integer matching input id\n"
        "- 'sentiment': {'label': 'positive'|'neutral'|'negative', 'score': float -1..1, 'confidence': float 0..1}\n"
        "- 'emotions': {'happy': float 0..1, 'angry': float 0..1, 'sad': float 0..1, 'fear': float 0..1, 'surprise': float 0..1}\n"
        "- 'aspects': list of {'aspect': string, 'sentiment_label': 'positive'|'neutral'|'negative', 'sentiment_score': float -1..1} "
        "ONLY for aspects from the provided list that are actually discussed in that review."
    )
    user_payload = {
        "aspects_to_track": aspects_list,
        "reviews": compact_reviews,
    }

    data = groq_json(
        [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": json.dumps(user_payload, ensure_ascii=False)},
        ],
        max_tokens=min(4096, 350 * len(compact_reviews) + 400),
        temperature=0.0,
    )
    if not data or not isinstance(data.get("results"), list):
        return {}

    allowed_aspects = set(aspects_list)
    parsed_map: Dict[int, Dict[str, Any]] = {}
    for entry in data["results"]:
        if not isinstance(entry, dict) or "id" not in entry:
            continue
        try:
            rid = int(entry["id"])
        except (TypeError, ValueError):
            continue

        s_raw = entry.get("sentiment") or {}
        sentiment = _normalize_sentiment(
            s_raw.get("label"),
            s_raw.get("score"),
            s_raw.get("confidence"),
        )
        emotions = _normalize_emotions(entry.get("emotions"))

        aspects_out: List[Dict[str, Any]] = []
        seen_aspects = set()
        for asp in entry.get("aspects") or []:
            if not isinstance(asp, dict):
                continue
            name = str(asp.get("aspect") or "").strip().lower()
            if not name or (allowed_aspects and name not in allowed_aspects) or name in seen_aspects:
                continue
            seen_aspects.add(name)
            norm_asp = _normalize_sentiment(
                asp.get("sentiment_label"),
                asp.get("sentiment_score"),
                abs(float(asp.get("sentiment_score") or 0.5)),
            )
            aspects_out.append({
                "aspect": name,
                "sentiment_label": norm_asp["label"],
                "sentiment_score": norm_asp["score"],
            })

        parsed_map[rid] = {
            "sentiment": sentiment,
            "emotions": emotions,
            "aspects": aspects_out,
        }

    return parsed_map
