import json

from nlp.groq_client import groq_chat


def generate_response_suggestions(brand_name: str, alert_description: str, top_complaints: list) -> str:
    default_text = (
        "1. Monitor the situation closely and isolate the cause.\n"
        "2. Acknowledge customer frustration transparently.\n"
        "3. Deploy an immediate technical or policy resolution."
    )

    complaint_str = ", ".join(top_complaints) if top_complaints else "general brand dissatisfaction"
    messages = [
        {"role": "system", "content": "You are an elite crisis-management PR AI."},
        {
            "role": "user",
            "content": (
                f"A brand named '{brand_name}' just had a severe data alert: '{alert_description}'. "
                f"Top customer complaints involve: {complaint_str}. Give 3 short, actionable tactical "
                "response suggestions formatted exactly as a numbered list. No introductions, no pleasantries, just the 3 bullet points."
            ),
        },
    ]

    content = groq_chat(messages, max_tokens=500, temperature=0.5)
    return content.strip() if content and content.strip() else default_text


def generate_brand_health_strategy(brand_name: str, brand_brief: dict) -> str:
    default_text = (
        "1. Monitor sentiment closely.\n"
        "2. Acknowledge feedback.\n"
        "3. Address emerging issues."
    )

    brief_json = json.dumps(brand_brief, indent=2)
    messages = [
        {"role": "system", "content": "You are a senior brand strategist."},
        {
            "role": "user",
            "content": (
                f"A brand named '{brand_name}' needs a strategic response based on this multi-source brand health brief:\n\n"
                f"{brief_json}\n\n"
                "Give 3 short, actionable tactical response suggestions based on the specific data provided. "
                "Format exactly as a numbered list. No introductions, no pleasantries, just the 3 bullet points."
            ),
        },
    ]

    content = groq_chat(messages, max_tokens=600, temperature=0.5)
    return content.strip() if content and content.strip() else default_text
