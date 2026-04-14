import os
from huggingface_hub import InferenceClient

def analyze_emotion(text: str) -> dict:
    hf_key = os.getenv("HF_API_KEY")
    default_resp = {"happy": 0.0, "angry": 0.0, "sad": 0.0, "fear": 0.0, "surprise": 0.0}
    
    if not hf_key:
        print("Missing HF_API_KEY for emotion analysis.")
        return default_resp

    client = InferenceClient(token=hf_key)

    try:
        response = client.zero_shot_classification(
            text=text[:512],
            candidate_labels=["happy", "angry", "sad", "fear", "surprise"], 
            model="facebook/bart-large-mnli"
        )
        
        if not response:
            return default_resp
            
        result = default_resp.copy()
        
        for item in response:
            lbl = item.label.lower()
            if lbl in result:
                result[lbl] = float(item.score)
                
        return result
        
    except Exception as e:
        print(f"Emotion API Error: {e}")
        return default_resp
