import os
from huggingface_hub import InferenceClient

EMOTION_MAP = {
    "anger": "angry",
    "disgust": "angry",
    "fear": "fear",
    "joy": "happy",
    "sadness": "sad",
    "surprise": "surprise",
}

def analyze_emotion(text: str) -> dict:
    hf_key = os.getenv("HF_API_KEY")
    default_resp = {"happy": 0.0, "angry": 0.0, "sad": 0.0, "fear": 0.0, "surprise": 0.0}
    
    if not hf_key:
        print("Missing HF_API_KEY for emotion analysis.")
        return default_resp

    client = InferenceClient(token=hf_key)
    max_retries = 3

    for attempt in range(max_retries):
        try:
            response = client.text_classification(
                text=text[:512],
                model="j-hartmann/emotion-english-roberta-large"
            )
            
            if not response:
                return default_resp
                
            result = default_resp.copy()
            
            for item in response:
                mapped = EMOTION_MAP.get(item.label.lower())
                if mapped:
                    result[mapped] = max(result[mapped], float(item.score))
                    
            return result
            
        except Exception as e:
            if attempt < max_retries - 1:
                import time
                print(f"Emotion API Error, retrying {attempt+1}/{max_retries}...")
                time.sleep(2 ** attempt)
            else:
                print(f"Emotion API Error: {e}")
                return default_resp
