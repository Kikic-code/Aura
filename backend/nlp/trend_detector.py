import pandas as pd

def detect_spikes(sentiment_results: list) -> list:
    """
    Executes the Pandas Volatility Scan (Model 4).
    Expects format: [{'date': '2023-10-01', 'label': 'negative'}, ...]
    """
    if not sentiment_results:
        return []

    df = pd.DataFrame(sentiment_results)
    
    if 'date' not in df.columns or 'label' not in df.columns:
        return []

    # Map datetime strings to pure date partitions
    df['date'] = pd.to_datetime(df['date'], errors='coerce').dt.date
    df = df.dropna(subset=['date'])
    
    if df.empty:
        return []
    
    df['label'] = df['label'].astype(str).str.strip().str.lower()
    daily_stats = df.groupby('date').agg(
        total_reviews=('label', 'count'),
        negative_reviews=('label', lambda s: (s == 'negative').sum()),
        positive_reviews=('label', lambda s: (s == 'positive').sum())
    ).reset_index().sort_values('date')

    for sentiment in ('negative', 'positive'):
        ratio_col = f'{sentiment}_ratio'
        rolling_avg_col = f'{sentiment}_rolling_avg'
        rolling_std_col = f'{sentiment}_rolling_std'
        spike_col = f'{sentiment}_is_spike'
        count_col = f'{sentiment}_reviews'

        daily_stats[ratio_col] = daily_stats[count_col] / daily_stats['total_reviews']
        daily_stats[rolling_avg_col] = daily_stats[ratio_col].rolling(window=7, min_periods=1).mean()
        daily_stats[rolling_std_col] = daily_stats[ratio_col].rolling(window=7, min_periods=1).std().fillna(0)
        daily_stats[spike_col] = daily_stats[ratio_col] > (
            daily_stats[rolling_avg_col] + (1.5 * daily_stats[rolling_std_col])
        )

    spikes = []
    for _, row in daily_stats.iterrows():
        for sentiment in ('negative', 'positive'):
            if row[f'{sentiment}_is_spike']:
                spikes.append({
                    'date': row['date'],
                    'sentiment': sentiment,
                    'ratio': float(row[f'{sentiment}_ratio']),
                    'rolling_avg': float(row[f'{sentiment}_rolling_avg']),
                    'rolling_std': float(row[f'{sentiment}_rolling_std'])
                })

    return spikes
