import os
import spacy
from huggingface_hub import InferenceClient

try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    nlp = None

LABEL_MAP = {"LABEL_0": "negative", "LABEL_1": "neutral", "LABEL_2": "positive", "negative": "negative", "neutral": "neutral", "positive": "positive"}

WINDOW_WORDS = 3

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

def _analyze_aspect_sentiment(text: str) -> dict:
    hf_key = os.getenv("HF_API_KEY")
    default = {"label": "neutral", "score": 0.0}
    if not hf_key:
        return default
    try:
        client = InferenceClient(token=hf_key)
        response = client.text_classification(
            text=text[:512],
            model="cardiffnlp/twitter-roberta-base-sentiment-latest"
        )
        if not response:
            return default
        top = response[0]
        label = LABEL_MAP.get(top.label, "neutral")
        score = float(top.score)
        if label == "negative":
            score = -score
        return {"label": label, "score": score}
    except Exception:
        return default

def extract_aspects(text: str, aspect_keywords: list) -> list:
    if not nlp or not aspect_keywords or not text:
        return []

    try:
        doc = nlp(text)
    except Exception:
        return []

    results = []
    keywords = [k.lower() for k in aspect_keywords]
    seen = set()

    for sent in doc.sents:
        sentence_text = sent.text.strip()
        if not sentence_text:
            continue

        for aspect in keywords:
            if aspect in sentence_text.lower():
                if aspect in seen:
                    continue
                seen.add(aspect)

                windowed = _extract_window(sentence_text, aspect)
                sentiment_data = _analyze_aspect_sentiment(windowed)

                results.append({
                    "aspect": aspect,
                    "sentence": windowed,
                    "sentiment_label": sentiment_data["label"],
                    "sentiment_score": sentiment_data["score"]
                })

    return results
