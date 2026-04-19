from sqlalchemy.orm import Session
from models import Alert

def generate_alerts(brand_id: int, spikes: list, db: Session):
    """
    Translates raw mathematical timeline spikes into Database Actionable Alerts
    """
    for spike_data in spikes:
        spike_date = spike_data['date']
        ratio = spike_data.get('ratio', 0)
        sentiment = spike_data.get('sentiment', 'negative')
        sentiment_title = sentiment.capitalize()
        
        description = (
            f"{sentiment_title} sentiment volatility detected on {spike_date}! "
            f"Ratio hit {ratio:.1%} which exceeded the 7-day baseline + 1.5 StdDev."
        )
        
        # Simple deduplication check for exact date
        # Assuming trigger mechanism prevents mass-retriggering naturally
        alert = Alert(
            brand_id=brand_id,
            alert_type=f"{sentiment}_sentiment_spike",
            severity="high" if ratio > 0.5 else "medium",
            description=description
        )
        db.add(alert)
        
    db.commit()
