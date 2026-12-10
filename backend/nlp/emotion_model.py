from nlp.groq_client import _normalize_emotions, groq_json, lexicon_emotion


def analyze_emotion(text: str) -> dict:
    default_resp = {"happy": 0.0, "angry": 0.0, "sad": 0.0, "fear": 0.0, "surprise": 0.0}
    if not text or not text.strip():
        return default_resp

    data = groq_json(
        [
            {
                "role": "system",
                "content": (
                    "Score the emotions expressed in the text from 0.0 to 1.0. "
                    'Return ONLY valid JSON with keys: "happy", "angry", "sad", "fear", "surprise".'
                ),
            },
            {"role": "user", "content": text[:1000]},
        ],
        max_tokens=400,
        temperature=0.0,
    )
    if data:
        return _normalize_emotions(data)

    return lexicon_emotion(text)
