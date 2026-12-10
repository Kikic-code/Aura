import re
import spacy

from nlp.groq_client import _normalize_sentiment, groq_json, vader_sentiment

try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    nlp = None

WINDOW_WORDS = 3


def _split_sentences(text: str) -> list[str]:
    if nlp:
        try:
            return [sent.text.strip() for sent in nlp(text).sents if sent.text.strip()]
        except Exception:
            pass
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if s.strip()]


def _extract_window(text: str, keyword: str) -> str:
    tokens = text.split()
    keyword_lower = keyword.lower()
    stripped = [t.strip(".,!?;:()\"'") for t in tokens]
    for i, token_stripped in enumerate(stripped):
        if keyword_lower == token_stripped.lower():
            start = max(0, i - WINDOW_WORDS)
            end = min(len(tokens), i + WINDOW_WORDS + 1)
            return " ".join(tokens[start:end])
    return text


def _analyze_aspect_sentiment(text: str, aspect: str = "", use_llm: bool = True) -> dict:
    if use_llm:
        data = groq_json(
            [
                {
                    "role": "system",
                    "content": (
                        "Analyze sentiment specifically toward the target aspect in this snippet. "
                        'Return ONLY valid JSON: {"label": "positive"|"neutral"|"negative", "score": -1.0 to 1.0, "confidence": 0.0 to 1.0}.'
                    ),
                },
                {"role": "user", "content": f"Aspect: {aspect or 'general'}\nSnippet: {text[:512]}"},
            ],
            max_tokens=400,
            temperature=0.0,
        )
        if data and "label" in data:
            norm = _normalize_sentiment(data.get("label"), data.get("score"), data.get("confidence"))
            return {"label": norm["label"], "score": norm["score"]}

    fallback = vader_sentiment(text)
    return {"label": fallback["label"], "score": fallback["score"]}


def extract_aspects(text: str, aspect_keywords: list, use_llm: bool = True) -> list:
    if not aspect_keywords or not text:
        return []

    sentences = _split_sentences(text)
    if not sentences:
        return []

    results = []
    keywords = [k.lower() for k in aspect_keywords if k and k.strip()]
    seen = set()

    for sentence_text in sentences:
        lowered_sentence = sentence_text.lower()
        for aspect in keywords:
            if aspect in lowered_sentence:
                if aspect in seen:
                    continue
                seen.add(aspect)

                windowed = _extract_window(sentence_text, aspect)
                sentiment_data = _analyze_aspect_sentiment(windowed, aspect, use_llm=use_llm)

                results.append({
                    "aspect": aspect,
                    "sentence": windowed,
                    "sentiment_label": sentiment_data["label"],
                    "sentiment_score": sentiment_data["score"],
                })

    return results
