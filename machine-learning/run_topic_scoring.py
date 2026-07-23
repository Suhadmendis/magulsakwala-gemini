import argparse

from db import get_remote_connection, load_channel_video_comments, load_short_topics, update_short_topic_scores
from topic_scoring import build_comment_index, score_topic


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--limit', type=int, default=None, help='only score the first N short_topics rows')
    parser.add_argument('--topic-id', type=int, default=None, help='score a single short_topics row by id')
    parser.add_argument('--dry-run', action='store_true', help='print scores without writing to short_topics')
    args = parser.parse_args()

    print('Loading local comments...')
    comments_df = load_channel_video_comments()
    comments_df = comments_df[comments_df['text'].notna()]
    print(f'{len(comments_df)} comments with text available.')

    print('Indexing comments by zodiac/planet keyword + sentiment...')
    records, keyword_groups = build_comment_index(comments_df)
    print(f'{len(records)} comments mention a zodiac sign or planet (candidate pool).')

    print('Loading short_topics from remote DB...')
    topics_df = load_short_topics(limit=args.limit, topic_id=args.topic_id)
    print(f'{len(topics_df)} topics to score.')

    results = []
    for row in topics_df.itertuples(index=False):
        result = score_topic(row.topic, row.category, records, keyword_groups)
        if result is None:
            print(f'  [{row.id}] {row.topic}  -> no matching comments, skipped')
            continue
        print(
            f"  [{row.id}] {row.topic}  -> "
            f"matched={result['matched_comments']} positive={result['positive']} "
            f"negative={result['negative']} score={result['score']}"
        )
        results.append({
            'id': row.id,
            'positive': result['positive'],
            'negative': result['negative'],
            'score': result['score'],
        })

    if args.dry_run:
        print(f'Dry run: {len(results)} rows would be updated. No writes made.')
        return

    remote_conn = get_remote_connection()
    update_short_topic_scores(remote_conn, results)
    remote_conn.close()
    print(f'Updated {len(results)} rows in short_topics.')


if __name__ == '__main__':
    main()
