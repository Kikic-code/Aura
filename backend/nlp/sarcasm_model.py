import os
from huggingface_hub import InferenceClient
import time

LABEL_MAP = {
    "irony": "sarcastic",
    "non_irony": "not_sarcastic",
    "LABEL_0": "not_sarcastic",
    "LABEL_1": "sarcastic",
}

def detect_sarcasm(text: str) -> dict:
    hf_key = os.getenv("HF_API_KEY")
    default_resp = {"label": "not_sarcastic", "confidence": 0.0}

    if not hf_key:
        print("Missing HF_API_KEY for sarcasm detection.")
        return default_resp

    client = InferenceClient(token=hf_key)
    max_retries = 3

    for attempt in range(max_retries):
        try:
            response = client.text_classification(
                text=text[:512],
                model="cardiffnlp/twitter-roberta-base-irony"
            )

            if not response:
                return default_resp

            top = response[0]
            label = LABEL_MAP.get(top.label.lower(), "not_sarcastic")
            confidence = float(top.score)

            return {"label": label, "confidence": confidence}

        except Exception as e:
            if attempt < max_retries - 1:
                print(f"Sarcasm API Error, retrying {attempt+1}/{max_retries}...")
                time.sleep(2 ** attempt)
            else:
                print(f"Sarcasm API Error: {e}")
                return default_resp
