import spacy
from nlp.sentiment_model import analyze_sentiment

try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    print("Spacy model 'en_core_web_sm' not found in path. Trying to download fallback...")
    try:
        from spacy.cli import download
        download("en_core_web_sm")
        nlp = spacy.load("en_core_web_sm")
    except Exception:
        print("Failed to map spacy fallback...")
        nlp = None

def extract_aspects(text: str, aspect_keywords: list) -> list:
    """
    Slices paragraph into structural sentences. 
    If an aspect keyword is detected, it runs the sentiment model exclusively on that sentence segment.
    """
    if not nlp or not aspect_keywords or not text:
        return []
        
    try:
        doc = nlp(text)
    except Exception:
        return []

    results = []
    keywords = [k.lower() for k in aspect_keywords]

    for sent in doc.sents:
        sentence_str = sent.text.lower()
        
        for aspect in keywords:
            if aspect in sentence_str:
                sentiment_data = analyze_sentiment(sent.text)
                
                results.append({
                    "aspect": aspect,
                    "sentence": sent.text.strip(),
                    "sentiment_label": sentiment_data["label"],
                    "sentiment_score": sentiment_data["score"]
                })
                
    return results
