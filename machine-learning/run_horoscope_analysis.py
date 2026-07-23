import pandas as pd

from comment_analysis import classify_emotion, normalize_text, score_sentiment, tokenize
from db import (
    ensure_horoscope_requests_table,
    get_connection,
    load_channel_video_comments,
    load_channel_videos,
    upsert_horoscope_requests,
)
from horoscope_analysis import extract_entities, is_horoscope_request, weak_label_intent
from marriage_analysis import train_intent_classifier


def main():
    print('Loading comments and videos...')
    comments_df = load_channel_video_comments()
    comments_df = comments_df[comments_df['text'].notna()]
    videos_df = load_channel_videos()[['video_id', 'channel_ref']]

    print('Filtering horoscope-request comments...')
    horo_df = comments_df[comments_df['text'].apply(is_horoscope_request)].copy()
    horo_df['normalized_text'] = horo_df['text'].apply(normalize_text)
    print(f'{len(horo_df)} horoscope-request comments found (of {len(comments_df)} total).')

    print('Weak-labeling for classifier training (keyword-anchor pseudo-labels)...')
    horo_df['weak_intent'] = horo_df['normalized_text'].apply(weak_label_intent)

    print('Training TF-IDF + Logistic Regression request-type classifier...')
    model = train_intent_classifier(horo_df['normalized_text'], horo_df['weak_intent'])
    train_accuracy = model.score(horo_df['normalized_text'], horo_df['weak_intent'])
    print(f'Classifier train-set fit: {train_accuracy:.3f}')

    print('Scoring all horoscope-request comments...')
    probs = model.predict_proba(horo_df['normalized_text'])
    horo_df['request_type'] = model.classes_[probs.argmax(axis=1)]
    horo_df['confidence'] = probs.max(axis=1).round(3)

    print('Extracting sentiment, emotion, and structured entities...')
    horo_df['sentiment'] = horo_df['normalized_text'].apply(lambda t: score_sentiment(tokenize(t))[0])
    horo_df['emotion'] = horo_df.apply(lambda r: classify_emotion(r['text'] or '', tokenize(r['normalized_text'])), axis=1)
    entities = horo_df['normalized_text'].apply(extract_entities)

    horo_df = horo_df.merge(videos_df, on='video_id', how='left')

    print('Storing results in yt_horoscope_requests...')
    rows = []
    for (_, row), ent in zip(horo_df.iterrows(), entities):
        published_at = row['published_at']
        rows.append({
            'comment_id': row['comment_id'],
            'video_id': row['video_id'],
            'channel_ref': row.get('channel_ref'),
            'author_name': row.get('author_name'),
            'normalized_text': row['normalized_text'][:500],
            'request_type': row['request_type'],
            'confidence': float(row['confidence']),
            'sentiment': row['sentiment'],
            'emotion': row['emotion'],
            'birth_date': ent['birth_date'],
            'birth_time': ent['birth_time'],
            'birth_place': None,
            'zodiac_sign': ent['zodiac_sign'],
            'nakshatra': ent['nakshatra'],
            'gender': ent['gender'],
            'age': ent['age'],
            'like_count': int(row['like_count']) if pd.notna(row['like_count']) else 0,
            'published_at': published_at.to_pydatetime() if pd.notna(published_at) else None,
        })

    conn = get_connection()
    ensure_horoscope_requests_table(conn)
    upsert_horoscope_requests(conn, rows)
    conn.close()

    print(f'Stored {len(rows)} horoscope requests with ML-classified type + extracted entities.')


if __name__ == '__main__':
    main()
