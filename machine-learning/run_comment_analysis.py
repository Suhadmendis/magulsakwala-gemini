import argparse

import pandas as pd

from comment_analysis import analyze_comment
from db import (
    ensure_comment_analysis_table,
    get_connection,
    load_channel_video_comments,
    upsert_comment_analysis,
)
from keywords import match_keywords


def select_sample(df, sample_size):
    if sample_size <= 0 or sample_size >= len(df):
        return df
    top_liked = df.sort_values('like_count', ascending=False).head(sample_size // 2)
    remaining = df.drop(top_liked.index)
    random_part = remaining.sample(n=min(sample_size - len(top_liked), len(remaining)), random_state=42)
    return pd.concat([top_liked, random_part])


def flag_duplicates(rows, threshold=5):
    from collections import Counter
    counts = Counter(r['normalized_text'] for r in rows if r['normalized_text'])
    for r in rows:
        if r['normalized_text'] and counts[r['normalized_text']] >= threshold:
            r['spam_score'] = 1.0
    return rows


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--sample-size', type=int, default=5000)
    parser.add_argument('--all', action='store_true', help='process every comment instead of a sample')
    args = parser.parse_args()

    print('Loading comments...')
    df = load_channel_video_comments()
    df = df[df['text'].notna()]
    print(f'{len(df)} comments with text available.')

    if args.all:
        sample = df
    else:
        sample = select_sample(df, args.sample_size)
    print(f'Analyzing {len(sample)} comments...')

    rows = []
    for _, row in sample.iterrows():
        result = analyze_comment(row['text'], match_keywords)
        result['comment_id'] = row['comment_id']
        result['video_id'] = row['video_id']
        rows.append(result)

    rows = flag_duplicates(rows)

    conn = get_connection()
    ensure_comment_analysis_table(conn)
    upsert_comment_analysis(conn, rows)
    conn.close()

    print(f'Stored {len(rows)} analyzed comments in yt_comment_analysis.')


if __name__ == '__main__':
    main()
