import os
from huggingface_hub import InferenceClient
import time

LABEL_MAP = {"LABEL_0": "negative", "LABEL_1": "neutral", "LABEL_2": "positive", "negative": "negative", "neutral": "neutral", "positive": "positive"}

def analyze_sentiment(text: str) -> dict:
    hf_key = os.getenv("HF_API_KEY")
    default_resp = {"label": "neutral", "score": 0.0, "confidence": 0.0}
    
    if not hf_key:
        print("Missing HF_API_KEY for sentiment analysis.")
        return default_resp

    client = InferenceClient(token=hf_key)
    max_retries = 3

    for attempt in range(max_retries):
        try:
            response = client.text_classification(
                text=text[:512],
                model="cardiffnlp/twitter-roberta-base-sentiment-latest"
            )
            
            if not response:
                return default_resp

            top = response[0]
            label = LABEL_MAP.get(top.label, "neutral")
            confidence = float(top.score)

            score = 0.0
            if label == "positive":
                score = confidence
            elif label == "negative":
                score = -confidence
                
            return {"label": label, "score": score, "confidence": confidence}
            
        except Exception as e:
            if attempt < max_retries - 1:
                print(f"Sentiment API Error, retrying {attempt+1}/{max_retries}...")
                time.sleep(2 ** attempt)
            else:
                print(f"Sentiment API Error: {e}")
                return default_resp
