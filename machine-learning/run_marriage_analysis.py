import pandas as pd

from comment_analysis import normalize_text, score_sentiment, tokenize
from db import (
    ensure_marriage_comment_analysis_table,
    get_connection,
    load_channel_video_comments,
    load_channel_videos,
    upsert_marriage_comment_analysis,
)
from marriage_analysis import is_marriage_related, train_intent_classifier, train_topic_classifier, weak_label_intent, weak_label_topics


def main():
    print('Loading comments and videos...')
    comments_df = load_channel_video_comments()
    comments_df = comments_df[comments_df['text'].notna()]
    videos_df = load_channel_videos()[['video_id', 'channel_ref']]

    print('Filtering marriage-related comments...')
    marriage_df = comments_df[comments_df['text'].apply(is_marriage_related)].copy()
    marriage_df['normalized_text'] = marriage_df['text'].apply(normalize_text)
    print(f'{len(marriage_df)} marriage-related comments found (of {len(comments_df)} total).')

    print('Weak-labeling for classifier training (keyword-anchor pseudo-labels)...')
    marriage_df['weak_intent'] = marriage_df['normalized_text'].apply(weak_label_intent)
    marriage_df['weak_topics'] = marriage_df['normalized_text'].apply(weak_label_topics)

    print('Training TF-IDF + Logistic Regression intent classifier...')
    intent_model = train_intent_classifier(marriage_df['normalized_text'], marriage_df['weak_intent'])
    train_accuracy = intent_model.score(marriage_df['normalized_text'], marriage_df['weak_intent'])
    print(f'Intent classifier train-set fit: {train_accuracy:.3f}')

    print('Training TF-IDF + One-vs-Rest Logistic Regression topic classifier...')
    topic_model, topic_binarizer = train_topic_classifier(marriage_df['normalized_text'], marriage_df['weak_topics'])

    print('Scoring all marriage-related comments with trained models...')
    intent_probs = intent_model.predict_proba(marriage_df['normalized_text'])
    marriage_df['marriage_intent'] = intent_model.classes_[intent_probs.argmax(axis=1)]
    marriage_df['intent_confidence'] = intent_probs.max(axis=1).round(3)

    topic_preds = topic_model.predict(marriage_df['normalized_text'])
    marriage_df['marriage_topics'] = [
        ','.join(topic_binarizer.classes_[row.astype(bool)]) for row in topic_preds
    ]

    marriage_df['sentiment'] = marriage_df['normalized_text'].apply(
        lambda t: score_sentiment(tokenize(t))[0]
    )

    marriage_df = marriage_df.merge(videos_df, on='video_id', how='left')

    print('Storing results in yt_marriage_comment_analysis...')
    rows = []
    for _, row in marriage_df.iterrows():
        published_at = row['published_at']
        rows.append({
            'comment_id': row['comment_id'],
            'video_id': row['video_id'],
            'channel_ref': row.get('channel_ref'),
            'author_name': row.get('author_name'),
            'normalized_text': row['normalized_text'][:500],
            'sentiment': row['sentiment'],
            'marriage_intent': row['marriage_intent'],
            'intent_confidence': float(row['intent_confidence']),
            'marriage_topics': row['marriage_topics'][:300],
            'like_count': int(row['like_count']) if pd.notna(row['like_count']) else 0,
            'published_at': published_at.to_pydatetime() if pd.notna(published_at) else None,
        })

    conn = get_connection()
    ensure_marriage_comment_analysis_table(conn)
    upsert_marriage_comment_analysis(conn, rows)
    conn.close()

    print(f'Stored {len(rows)} marriage comments with ML-classified intent/topics.')


if __name__ == '__main__':
    main()
