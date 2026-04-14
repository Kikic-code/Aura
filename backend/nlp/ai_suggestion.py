import os
from huggingface_hub import InferenceClient

def generate_response_suggestions(brand_name: str, alert_description: str, top_complaints: list) -> str:
    hf_key = os.getenv("HF_API_KEY")
    default_text = "1. Monitor the situation closely and isolate the cause.\n2. Acknowledge customer frustration transparently.\n3. Deploy an immediate technical or policy resolution."

    if not hf_key:
        print("Missing HF_API_KEY for Generative AI Suggestions.")
        return default_text

    client = InferenceClient(token=hf_key)
    complaint_str = ", ".join(top_complaints) if top_complaints else "general brand dissatisfaction"
    
    messages = [
        {"role": "system", "content": "You are an elite crisis-management PR AI."},
        {"role": "user", "content": f"A brand named '{brand_name}' just had a severe data alert: '{alert_description}'. Top customer complaints involve: {complaint_str}. Give 3 short, actionable tactical response suggestions formatted exactly as a numbered list. No introductions, no pleasantries, just the 3 bullet points."}
    ]
    
    try:
        response = client.chat_completion(
            messages=messages, 
            model="meta-llama/Meta-Llama-3-8B-Instruct", 
            max_tokens=150, 
            temperature=0.5
        )
        if response and response.choices:
            return response.choices[0].message.content.strip()
            
        return default_text
        
    except Exception as e:
        print(f"Generative AI Exception: {e}")
        return default_text
