from nlp.groq_client import _normalize_sentiment, groq_json, vader_sentiment


def analyze_sentiment(text: str) -> dict:
    if not text or not text.strip():
        return {"label": "neutral", "score": 0.0, "confidence": 0.0}

    data = groq_json(
        [
            {
                "role": "system",
                "content": (
                    "Analyze the sentiment of the text. Return ONLY valid JSON: "
                    '{"label": "positive"|"neutral"|"negative", "score": -1.0 to 1.0, "confidence": 0.0 to 1.0}.'
                ),
            },
            {"role": "user", "content": text[:1000]},
        ],
        max_tokens=400,
        temperature=0.0,
    )
    if data and "label" in data:
        return _normalize_sentiment(
            data.get("label"),
            data.get("score"),
            data.get("confidence"),
        )

    return vader_sentiment(text)
