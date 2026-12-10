from nlp.groq_client import _clamp, groq_json


def detect_sarcasm(text: str) -> dict:
    default_resp = {"label": "not_sarcastic", "confidence": 0.0}
    if not text or not text.strip():
        return default_resp

    data = groq_json(
        [
            {
                "role": "system",
                "content": (
                    "Detect whether the text is sarcastic or ironic. Return ONLY valid JSON: "
                    '{"label": "sarcastic"|"not_sarcastic", "confidence": 0.0 to 1.0}.'
                ),
            },
            {"role": "user", "content": text[:1000]},
        ],
        max_tokens=400,
        temperature=0.0,
    )
    if not data:
        return default_resp

    raw_label = str(data.get("label", "not_sarcastic")).strip().lower()
    label = "sarcastic" if raw_label == "sarcastic" else "not_sarcastic"
    confidence = round(_clamp(data.get("confidence"), 0.0, 1.0, 0.0), 4)
    return {"label": label, "confidence": confidence}
