import os
from huggingface_hub import InferenceClient
import time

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
            # Utilizing Facebook's foundational BART inference which is permanently supported
            response = client.zero_shot_classification(
                text=text[:512],
                candidate_labels=["positive", "negative", "neutral"], 
                model="facebook/bart-large-mnli"
            )
            
            if not response:
                return default_resp
                
            top_pred = max(response, key=lambda x: x.score)
            label = top_pred.label.lower()
            confidence = float(top_pred.score)
            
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
