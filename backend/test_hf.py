import os, requests
from dotenv import load_dotenv
load_dotenv()

key = os.getenv("HF_API_KEY")
head = {"Authorization": f"Bearer {key}"}

# distilbert-base-uncased-finetuned-sst-2-english
try:
    r1 = requests.post("https://api-inference.huggingface.co/models/distilbert-base-uncased-finetuned-sst-2-english", headers=head, json={"inputs": "I love this"})
    print("Sent HTTP:", r1.status_code, r1.text[:100])
except Exception as e:
    print("Sent HTTP Err:", e)

# j-hartmann/emotion-english-distilroberta-base
try:
    r2 = requests.post("https://api-inference.huggingface.co/models/j-hartmann/emotion-english-distilroberta-base", headers=head, json={"inputs": "I love this"})
    print("Emo HTTP:", r2.status_code, r2.text[:100])
except Exception as e:
    print("Emo HTTP Err:", e)
