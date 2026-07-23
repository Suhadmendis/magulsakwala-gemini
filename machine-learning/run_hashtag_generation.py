import argparse

from db import get_remote_connection, load_short_topics_for_hashtags, update_short_topic_hashtags
from hashtag_generator import generate_hashtags


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--limit', type=int, default=None, help='only process the first N short_topics rows')
    parser.add_argument('--dry-run', action='store_true', help='print hashtags without writing to short_topics')
    args = parser.parse_args()

    print('Loading short_topics from remote DB...')
    topics_df = load_short_topics_for_hashtags(limit=args.limit)
    print(f'{len(topics_df)} topics to tag.')

    results = []
    for row in topics_df.itertuples(index=False):
        hashtags = generate_hashtags(row.topic, row.category, row.lagna)
        print(f'  [{row.id}] {row.topic}  -> {hashtags}')
        results.append({'id': row.id, 'hashtags': hashtags})

    if args.dry_run:
        print(f'Dry run: {len(results)} rows would be updated. No writes made.')
        return

    remote_conn = get_remote_connection()
    update_short_topic_hashtags(remote_conn, results)
    remote_conn.close()
    print(f'Updated {len(results)} rows in short_topics.')


if __name__ == '__main__':
    main()
