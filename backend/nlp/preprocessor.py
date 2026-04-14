import re

def clean_review_text(text: str) -> str:
    """
    Cleans raw review text for the HuggingFace models.
    Removes URLs but retains punctuation and emojis, which RoBERTa natively understands.
    """
    if not text:
        return ""
    # Strip URLs
    text = re.sub(r"http\S+", "", text)
    # Strip redundant whitespace
    text = " ".join(text.split())
    return text
