import pandas as pd

def detect_spikes(sentiment_results: list) -> list:
    """
    Executes the Pandas Volatility Scan (Model 4).
    Expects format: [{'date': '2023-10-01', 'is_negative': True}, ...]
    """
    if not sentiment_results:
        return []

    df = pd.DataFrame(sentiment_results)
    
    if 'date' not in df.columns or 'is_negative' not in df.columns:
        return []

    # Map datetime strings to pure date partitions
    df['date'] = pd.to_datetime(df['date'], errors='coerce').dt.date
    df = df.dropna(subset=['date'])
    
    if df.empty:
        return []
    
    daily_stats = df.groupby('date').agg(
        total_reviews=('is_negative', 'count'),
        negative_reviews=('is_negative', 'sum')
    ).reset_index()
    
    daily_stats['negative_ratio'] = daily_stats['negative_reviews'] / daily_stats['total_reviews']
    
    # 7-day rolling calculations
    daily_stats = daily_stats.sort_values('date')
    daily_stats['rolling_avg'] = daily_stats['negative_ratio'].rolling(window=7, min_periods=1).mean()
    daily_stats['rolling_std'] = daily_stats['negative_ratio'].rolling(window=7, min_periods=1).std().fillna(0)
    
    # Volatility Check (Mean + 1.5 StdDev)
    daily_stats['is_spike'] = daily_stats['negative_ratio'] > (
        daily_stats['rolling_avg'] + (1.5 * daily_stats['rolling_std'])
    )
    
    spikes_df = daily_stats[daily_stats['is_spike'] == True]
    
    return spikes_df.to_dict('records')
