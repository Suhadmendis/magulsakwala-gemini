from db import (
    ensure_commenter_demographics_table,
    get_connection,
    load_channel_video_comments,
    upsert_commenter_demographics,
)
from demographics_analysis import MODEL_VERSION, ensemble_predict, extract_first_name, name_signal, text_signal


def main():
    print('Loading comments...')
    comments_df = load_channel_video_comments()
    comments_df = comments_df[comments_df['author_name'].notna()]
    print(f'{len(comments_df)} comments from {comments_df["author_name"].nunique()} unique commenters.')

    print('Grouping comments by commenter...')
    grouped = comments_df.groupby('author_name')['text'].apply(list)

    print('Inferring demographics (name + self-identifying text signals)...')
    rows = []
    for author_name, texts in grouped.items():
        first_name = extract_first_name(author_name)
        n_sig = name_signal(first_name)
        t_sig = text_signal(texts)
        gender, confidence, evidence = ensemble_predict(n_sig, t_sig)
        rows.append({
            'author_name': author_name,
            'author_channel_id': None,  # not captured by yt_channel_video_comments
            'predicted_gender': gender,
            'confidence': confidence,
            'evidence_sources': evidence[:500],
            'total_comments': len(texts),
            'model_version': MODEL_VERSION,
        })

    conn = get_connection()
    ensure_commenter_demographics_table(conn)
    print(f'Storing {len(rows)} commenter demographic predictions...')
    batch_size = 5000
    for i in range(0, len(rows), batch_size):
        upsert_commenter_demographics(conn, rows[i:i + batch_size])
    conn.close()

    known = sum(1 for r in rows if r['predicted_gender'] != 'Unknown')
    print(f'Done. {known}/{len(rows)} commenters got a Male/Female prediction ({known / len(rows) * 100:.1f}%).')


if __name__ == '__main__':
    main()
