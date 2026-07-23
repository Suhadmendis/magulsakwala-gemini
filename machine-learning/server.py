import re
from collections import Counter

import numpy as np
import pandas as pd
from flask import Flask, jsonify, request
from flask_cors import CORS
from sklearn.cluster import KMeans
from sklearn.ensemble import RandomForestRegressor
from sklearn.feature_extraction.text import TfidfVectorizer

from db import (
    load_channels,
    load_channel_video_comments,
    load_channel_videos,
    load_comment_analysis,
    load_commenter_demographics,
    load_horoscope_requests,
    load_marriage_comment_analysis,
)
from graph_algorithms import (
    centrality_ranking,
    connected_components_summary,
    detect_communities,
    pagerank_ranking,
    shortest_path_between,
    similar_nodes,
    topic_cooccurrence_ranking,
)
from graph_builder import add_recommendation_node, build_marriage_graph, subgraph_to_json
from graph_queries import answer_query
from dashboard_lexicons import EMOTION_DISPLAY_MAP, INTENT_BUCKET_MAP, MATCHMAKING_TERMS
from horoscope_lexicons import INTENT_ANCHORS as HOROSCOPE_INTENT_ANCHORS
from keywords import KEYWORDS, match_keywords
from lexicons import INTENT_KEYWORDS
from marriage_lexicons import TOPIC_ANCHORS

app = Flask(__name__)
CORS(app)

STOPWORDS = {
    'the', 'and', 'for', 'you', 'are', 'this', 'that', 'with', 'was', 'have',
    'has', 'not', 'but', 'all', 'can', 'will', 'your', 'from', 'they', 'what',
    'when', 'where', 'how',
}

print('Loading data from local DB...')
channels_df = load_channels()
videos_df = load_channel_videos()
comments_df = load_channel_video_comments()
videos_df['published_at'] = pd.to_datetime(videos_df['published_at'], errors='coerce')
videos_df = videos_df.merge(
    channels_df[['reference', 'subscriber_count']],
    left_on='channel_ref', right_on='reference', how='left', suffixes=('', '_channel'),
)
comments_df = comments_df.merge(videos_df[['video_id', 'channel_ref']], on='video_id', how='left')
print(f'Loaded {len(channels_df)} channels, {len(videos_df)} videos, {len(comments_df)} comments')

CHANNEL_TITLES = {
    ref: title for ref, title in zip(channels_df['reference'], channels_df['title'])
    if pd.notna(ref) and pd.notna(title)
}


def channel_title(channel_ref, default='Unknown'):
    """O(1) title lookup — avoids `.loc[...].squeeze()` on possibly-empty
    filters, which stays an ambiguous Series (not NaN/scalar) on zero matches."""
    return CHANNEL_TITLES.get(channel_ref, default)


def safe_int(value, default=0):
    """int() that doesn't raise on NaN (nullable DB columns load as float NaN)."""
    if value is None or pd.isna(value):
        return default
    return int(value)


def build_title_features(df):
    feats = pd.DataFrame(index=df.index)
    titles = df['title'].fillna('')
    feats['title_length'] = titles.str.len()
    feats['has_year'] = titles.str.contains(r'20\d{2}').astype(int)
    feats['subscriber_count'] = df['subscriber_count'].fillna(0)
    feats['log_subscribers'] = np.log1p(feats['subscriber_count'])
    for label, subs in KEYWORDS.items():
        pattern = '|'.join(re.escape(s) for s in subs)
        feats[label] = titles.str.contains(pattern).astype(int)
    return feats


print('Training title -> views model...')
_valid = videos_df[videos_df['view_count'].notna() & videos_df['title'].notna()]
_X = build_title_features(_valid)
_y = np.log1p(_valid['view_count'])
_model = RandomForestRegressor(n_estimators=200, max_depth=8, random_state=42, n_jobs=-1)
_model.fit(_X, _y)
_feature_names = list(_X.columns)
print('Model trained on', len(_valid), 'videos.')


@app.route('/api/title-predictor/importances')
def title_predictor_importances():
    ranked = sorted(zip(_feature_names, _model.feature_importances_), key=lambda x: x[1], reverse=True)[:15]
    return jsonify([{'feature': f, 'importance': round(float(v), 4)} for f, v in ranked])


@app.route('/api/title-predictor/predict', methods=['POST'])
def title_predictor_predict():
    body = request.get_json(force=True) or {}
    title = body.get('title', '')
    raw_subscriber_count = body.get('subscriber_count')
    subscriber_count = float(raw_subscriber_count) if raw_subscriber_count is not None \
        else float(videos_df['subscriber_count'].median())
    row = pd.DataFrame([{'title': title, 'subscriber_count': subscriber_count}])
    X = build_title_features(row)
    predicted_views = int(np.expm1(_model.predict(X)[0]))
    detected = [label for label in KEYWORDS if X.iloc[0][label] == 1]
    return jsonify({
        'predicted_views': predicted_views,
        'detected_keywords': detected,
        'title_length': int(X.iloc[0]['title_length']),
    })


@app.route('/api/topic-trends')
def topic_trends():
    rows = []
    for label, subs in KEYWORDS.items():
        pattern = '|'.join(re.escape(s) for s in subs)
        subset = videos_df[videos_df['title'].fillna('').str.contains(pattern)]
        if len(subset) < 15:
            continue
        rows.append({
            'keyword': label,
            'video_count': int(len(subset)),
            'avg_views': round(float(subset['view_count'].mean()), 0),
            'median_views': round(float(subset['view_count'].median()), 0),
        })
    rows.sort(key=lambda r: r['avg_views'], reverse=True)
    return jsonify(rows)


def tokenize(text):
    return re.findall(r'[඀-෿a-zA-Z]+', text or '')


@app.route('/api/comment-demand')
def comment_demand():
    weighted = Counter()
    for text, likes in zip(comments_df['text'].fillna(''), comments_df['like_count'].fillna(0)):
        for tok in tokenize(text):
            tok_l = tok.lower()
            if len(tok_l) < 3 or tok_l in STOPWORDS:
                continue
            weighted[tok_l] += 1 + likes

    topic_counts = Counter()
    for text in comments_df['text'].fillna(''):
        for label in match_keywords(text):
            topic_counts[label] += 1

    return jsonify({
        'top_words': [{'word': w, 'weighted_score': int(c)} for w, c in weighted.most_common(30)],
        'top_topics_requested': [{'keyword': k, 'mentions': c} for k, c in topic_counts.most_common(20)],
    })


@app.route('/api/topic-gaps')
def topic_gaps():
    comment_topic_counts = Counter()
    for text in comments_df['text'].fillna(''):
        for label in match_keywords(text):
            comment_topic_counts[label] += 1

    video_topic_counts = Counter()
    for text in videos_df['title'].fillna(''):
        for label in match_keywords(text):
            video_topic_counts[label] += 1

    rows = []
    for label in KEYWORDS:
        demand = comment_topic_counts.get(label, 0)
        if demand < 5:
            continue
        coverage = video_topic_counts.get(label, 0)
        rows.append({
            'keyword': label,
            'comment_mentions': demand,
            'video_mentions': coverage,
            'gap_score': round(demand / (coverage + 1), 2),
        })
    rows.sort(key=lambda r: r['gap_score'], reverse=True)
    return jsonify(rows[:20])


@app.route('/api/cadence-benchmark')
def cadence_benchmark():
    def bucket(subs):
        if subs is None or pd.isna(subs):
            return 'Unknown'
        if subs < 50_000:
            return '<50K'
        if subs < 200_000:
            return '50K-200K'
        if subs < 1_000_000:
            return '200K-1M'
        return '1M+'

    grouped = videos_df.dropna(subset=['published_at']).groupby('channel_ref').agg(
        video_count=('video_id', 'count'),
        avg_views=('view_count', 'mean'),
        first_video=('published_at', 'min'),
        last_video=('published_at', 'max'),
    ).reset_index()
    grouped = grouped.merge(
        channels_df[['reference', 'title', 'subscriber_count']],
        left_on='channel_ref', right_on='reference', how='left',
    )
    grouped['months_active'] = ((grouped['last_video'] - grouped['first_video']).dt.days / 30.44).clip(lower=1)
    grouped['videos_per_month'] = grouped['video_count'] / grouped['months_active']
    grouped['bucket'] = grouped['subscriber_count'].apply(bucket)

    bucket_stats = grouped.groupby('bucket').agg(
        channels=('channel_ref', 'count'),
        avg_videos_per_month=('videos_per_month', 'mean'),
        avg_views_per_video=('avg_views', 'mean'),
    ).reset_index()

    top_channels = grouped.sort_values('avg_views', ascending=False).head(15)[
        ['title', 'subscriber_count', 'video_count', 'videos_per_month', 'avg_views']
    ]

    def clean(records):
        return [{k: (round(v, 1) if isinstance(v, float) else v) for k, v in r.items()} for r in records]

    return jsonify({
        'bucket_stats': clean(bucket_stats.to_dict('records')),
        'top_channels': clean(top_channels.to_dict('records')),
    })


@app.route('/api/comment-intelligence/summary')
def comment_intelligence_summary():
    try:
        analysis_df = load_comment_analysis()
    except Exception:
        analysis_df = pd.DataFrame()

    if analysis_df.empty:
        return jsonify({
            'populated': False,
            'message': 'No analyzed comments yet. Run: python run_comment_analysis.py --sample-size 5000',
        })

    def value_counts(col):
        counts = analysis_df[col].value_counts()
        return [{'label': str(k), 'count': int(v)} for k, v in counts.items()]

    toxic_examples = analysis_df[analysis_df['toxicity_score'] > 0].sort_values(
        'toxicity_score', ascending=False
    ).head(10)[['normalized_text', 'toxicity_score', 'profanity_score']].to_dict('records')

    spam_examples = analysis_df[analysis_df['spam_score'] > 0].head(10)[
        ['normalized_text', 'spam_score']
    ].to_dict('records')

    return jsonify({
        'populated': True,
        'sample_size': int(len(analysis_df)),
        'sentiment': value_counts('sentiment'),
        'emotion': value_counts('emotion'),
        'intent': value_counts('intent'),
        'language': value_counts('language'),
        'toxicity_flagged': int((analysis_df['toxicity_score'] > 0).sum()),
        'profanity_flagged': int((analysis_df['profanity_score'] > 0).sum()),
        'spam_flagged': int((analysis_df['spam_score'] > 0).sum()),
        'toxic_examples': toxic_examples,
        'spam_examples': spam_examples,
    })


@app.route('/api/comment-intelligence/marriage')
def marriage_analysis():
    try:
        analysis_df = load_comment_analysis()
    except Exception:
        analysis_df = pd.DataFrame()

    marriage_comments = analysis_df[analysis_df['intent'] == 'marriage'] if not analysis_df.empty else pd.DataFrame()

    sentiment_breakdown = []
    if not marriage_comments.empty:
        counts = marriage_comments['sentiment'].value_counts()
        sentiment_breakdown = [{'label': str(k), 'count': int(v)} for k, v in counts.items()]

    examples = marriage_comments.head(15)[['normalized_text', 'sentiment', 'video_id']].to_dict('records') if not marriage_comments.empty else []

    pattern = '|'.join(re.escape(k) for k in INTENT_KEYWORDS['marriage'])
    marriage_videos = videos_df[videos_df['title'].fillna('').str.contains(pattern, case=False)]
    overall_avg_views = float(videos_df['view_count'].mean())
    marriage_avg_views = float(marriage_videos['view_count'].mean()) if len(marriage_videos) else 0.0

    top_marriage_videos = marriage_videos.sort_values('view_count', ascending=False).head(10)[
        ['title', 'view_count', 'channel_ref']
    ].to_dict('records')

    return jsonify({
        'populated': True,
        'comment_analysis_sample_size': int(len(analysis_df)),
        'marriage_comment_count': int(len(marriage_comments)),
        'sentiment_breakdown': sentiment_breakdown,
        'example_comments': examples,
        'marriage_video_count': int(len(marriage_videos)),
        'overall_avg_views': round(overall_avg_views, 0),
        'marriage_avg_views': round(marriage_avg_views, 0),
        'top_marriage_videos': top_marriage_videos,
    })


def _load_marriage_df():
    try:
        df = load_marriage_comment_analysis()
    except Exception:
        return pd.DataFrame()
    if df.empty:
        return df
    df['published_at'] = pd.to_datetime(df['published_at'], errors='coerce')
    df['topic_list'] = df['marriage_topics'].fillna('').apply(lambda s: [t for t in s.split(',') if t])
    return df


def _not_populated():
    return jsonify({
        'populated': False,
        'message': 'No marriage analysis yet. Run: python run_marriage_analysis.py',
    })


@app.route('/api/marriage/intent-detection')
def marriage_intent_detection():
    df = _load_marriage_df()
    if df.empty:
        return _not_populated()
    counts = df['marriage_intent'].value_counts()
    avg_confidence = df.groupby('marriage_intent')['intent_confidence'].mean()
    return jsonify({
        'populated': True,
        'total_marriage_comments': int(len(df)),
        'intents': [
            {'label': str(k), 'count': int(v), 'avg_confidence': round(float(avg_confidence[k]), 2)}
            for k, v in counts.items()
        ],
    })


def _topic_coverage():
    coverage = {}
    for topic, anchors in TOPIC_ANCHORS.items():
        pattern = '|'.join(re.escape(a) for a in anchors)
        coverage[topic] = int(videos_df['title'].fillna('').str.contains(pattern, case=False).sum())
    return coverage


def _topic_signals(df):
    """Per-topic demand, coverage, recent growth, engagement, and MKGI score.

    MKGI = (Question Volume x Trend Growth x Engagement) / Existing Videos
    """
    has_dates = df['published_at'].notna().any()
    now = df['published_at'].max() if has_dates else pd.Timestamp.now()
    recent_cutoff = now - pd.Timedelta(days=30)
    prior_cutoff = now - pd.Timedelta(days=60)

    demand, recent_demand, prior_demand = Counter(), Counter(), Counter()
    engagement_sum, engagement_n = Counter(), Counter()

    for _, row in df.iterrows():
        likes = row['like_count'] if pd.notna(row['like_count']) else 0
        pub = row['published_at']
        for t in row['topic_list']:
            demand[t] += 1
            engagement_sum[t] += 1 + likes
            engagement_n[t] += 1
            if pd.notna(pub):
                if pub >= recent_cutoff:
                    recent_demand[t] += 1
                elif pub >= prior_cutoff:
                    prior_demand[t] += 1

    coverage = _topic_coverage()
    rows = []
    for topic in TOPIC_ANCHORS:
        d = demand.get(topic, 0)
        if d == 0:
            continue
        c = coverage.get(topic, 0)
        growth = round((recent_demand.get(topic, 0) + 1) / (prior_demand.get(topic, 0) + 1), 2)
        engagement = round(engagement_sum[topic] / max(engagement_n[topic], 1), 2)
        gap_score = round(d / max(c, 1), 2)
        mkgi = round((d * growth * engagement) / max(c, 1), 2)
        rows.append({
            'topic': topic, 'demand': d, 'coverage': c, 'gap_score': gap_score,
            'growth': growth, 'engagement': engagement, 'mkgi': mkgi,
        })
    return rows


@app.route('/api/marriage/topics')
def marriage_topics():
    df = _load_marriage_df()
    if df.empty:
        return _not_populated()
    counter = Counter()
    for topics in df['topic_list']:
        counter.update(topics)
    total = int(len(df))
    growth_by_topic = {r['topic']: r['growth'] for r in _topic_signals(df)}
    return jsonify({
        'populated': True,
        'topics': [
            {
                'label': k, 'count': int(v),
                'percentage': round(v / total * 100, 2),
                'growth': growth_by_topic.get(k, 1.0),
            }
            for k, v in counter.most_common()
        ],
    })


@app.route('/api/marriage/demand')
def marriage_demand():
    df = _load_marriage_df()
    if df.empty:
        return _not_populated()

    total_comments = int(len(comments_df))
    total_marriage = int(len(df))

    total_by_channel = comments_df.groupby('channel_ref').size().rename('total_comments')
    marriage_by_channel = df.groupby('channel_ref').agg(
        marriage_comments=('comment_id', 'count'),
        unique_users=('author_name', 'nunique'),
    )
    merged = marriage_by_channel.join(total_by_channel, how='left').reset_index()
    merged = merged.merge(channels_df[['reference', 'title']], left_on='channel_ref', right_on='reference', how='left')
    merged['marriage_pct'] = (merged['marriage_comments'] / merged['total_comments'] * 100).round(2)
    merged = merged.sort_values('marriage_comments', ascending=False).head(20)

    return jsonify({
        'populated': True,
        'total_comments': total_comments,
        'total_marriage_comments': total_marriage,
        'marriage_pct_overall': round(total_marriage / total_comments * 100, 3),
        'videos_with_marriage_discussion': int(df['video_id'].nunique()),
        'channels_with_marriage_discussion': int(df['channel_ref'].nunique()),
        'unique_commenters': int(df['author_name'].nunique()),
        'channels': merged[['title', 'marriage_comments', 'total_comments', 'marriage_pct', 'unique_users']]
        .fillna({'title': 'Unknown'}).to_dict('records'),
    })


@app.route('/api/marriage/videos')
def marriage_videos():
    df = _load_marriage_df()
    if df.empty:
        return _not_populated()

    total_by_video = comments_df.groupby('video_id').size().rename('total_comments')
    marriage_agg = df.groupby('video_id').agg(marriage_comments=('comment_id', 'count'), comment_likes=('like_count', 'sum'))
    merged = marriage_agg.join(total_by_video, how='left').reset_index()
    merged = merged.merge(videos_df[['video_id', 'title', 'view_count', 'published_at']], on='video_id', how='left')
    merged['marriage_pct'] = (merged['marriage_comments'] / merged['total_comments'] * 100).round(2)
    merged['marriage_density'] = (merged['marriage_pct'] * 10).round(1)  # per 1,000 comments
    merged['engagement_per_1k_views'] = (merged['marriage_comments'] / merged['view_count'].replace(0, np.nan) * 1000).round(2)
    merged = merged.sort_values('marriage_comments', ascending=False).head(20)
    merged['published_at'] = merged['published_at'].astype(str)

    return jsonify({
        'populated': True,
        'videos': merged[[
            'title', 'marriage_comments', 'total_comments', 'marriage_pct', 'marriage_density',
            'view_count', 'comment_likes', 'engagement_per_1k_views', 'published_at',
        ]].fillna(0).to_dict('records'),
    })


@app.route('/api/marriage/gaps')
def marriage_gaps():
    df = _load_marriage_df()
    if df.empty:
        return _not_populated()
    rows = _topic_signals(df)
    rows.sort(key=lambda r: r['gap_score'], reverse=True)
    return jsonify({'populated': True, 'gaps': rows})


@app.route('/api/marriage/mkgi')
def marriage_mkgi():
    df = _load_marriage_df()
    if df.empty:
        return _not_populated()
    rows = _topic_signals(df)
    rows.sort(key=lambda r: r['mkgi'], reverse=True)
    return jsonify({'populated': True, 'ranking': rows})


print('Building marriage knowledge graph...')
_graph_df = _load_marriage_df()
if not _graph_df.empty:
    marriage_graph = build_marriage_graph(_graph_df, videos_df, channels_df)
    _graph_topic_signals = _topic_signals(_graph_df)
    _graph_channel_comment_counts = _graph_df.groupby('channel_ref').size().to_dict()
    if _graph_topic_signals:
        _top_signal = max(_graph_topic_signals, key=lambda r: r['mkgi'])
        _anchor = TOPIC_ANCHORS[_top_signal['topic']][0]
        add_recommendation_node(
            marriage_graph, _top_signal['topic'],
            f'2026 {_anchor} ගැන ලග්න පලාපල සහ විවාහ යෝග',
            confidence=0.5, estimated_views=0,
        )
else:
    marriage_graph = None
    _graph_topic_signals = []
    _graph_channel_comment_counts = {}
print(f'Graph built: {marriage_graph.number_of_nodes() if marriage_graph else 0} nodes, '
      f'{marriage_graph.number_of_edges() if marriage_graph else 0} edges')


def _graph_not_populated():
    return jsonify({'populated': False, 'message': 'No marriage graph yet. Run: python run_marriage_analysis.py'})


@app.route('/api/graph/network')
def graph_network():
    if marriage_graph is None:
        return _graph_not_populated()
    view = request.args.get('view', 'full')
    G = marriage_graph

    if view == 'topic-network':
        nodes = [n for n, d in G.nodes(data=True) if d.get('type') == 'Topic']
    elif view == 'channel-video-topic':
        top_channels = sorted(
            [n for n, d in G.nodes(data=True) if d.get('type') == 'Channel'],
            key=lambda n: G.out_degree(n), reverse=True,
        )[:12]
        nodes = set(top_channels)
        for c in top_channels:
            nodes.update(v for _, v in G.out_edges(c))
        for v in list(nodes):
            if G.nodes[v].get('type') == 'Video':
                nodes.update(t for _, t in G.out_edges(v) if G.nodes[t].get('type') == 'Topic')
    elif view == 'audience':
        users = [n for n, d in G.nodes(data=True) if d.get('type') == 'User']
        nodes = set(users)
        for u in users:
            nodes.update(t for _, t in G.out_edges(u) if G.nodes[t].get('type') == 'Topic')
    elif view == 'competitor':
        channels = [n for n, d in G.nodes(data=True) if d.get('type') == 'Channel']
        pairs = similar_nodes(G, 'Channel', 'SPECIALIZES_IN', top_n=25)
        nodes = set(channels)
        edges = [{'source': p['a']['id'], 'target': p['b']['id'], 'type': 'SIMILAR_TO', 'weight': p['similarity']} for p in pairs]
        node_dicts = [G.nodes[n] | {'id': n} for n in nodes if n in G]
        return jsonify({
            'populated': True,
            'nodes': [{'id': n, 'label': G.nodes[n]['label'], 'type': G.nodes[n]['type']} for n in nodes if n in G],
            'edges': edges,
        })
    elif view == 'recommendation':
        nodes = {'recommendation:top'} if 'recommendation:top' in G else set()
        for n in list(nodes):
            nodes.update(u for u, _ in G.in_edges(n))
        for t in list(nodes):
            nodes.update(v for _, v in G.out_edges(t) if G.nodes[v].get('type') == 'Topic')
            nodes.update(u for u, _ in G.in_edges(t) if G.nodes[u].get('type') == 'Channel')
    else:
        nodes = set(G.nodes)
        if len(nodes) > 250:
            by_degree = sorted(nodes, key=lambda n: G.degree(n), reverse=True)[:250]
            nodes = set(by_degree)

    return jsonify({'populated': True, **subgraph_to_json(G, nodes)})


@app.route('/api/graph/pagerank')
def graph_pagerank():
    if marriage_graph is None:
        return _graph_not_populated()
    node_type = request.args.get('type')
    return jsonify({'populated': True, 'ranking': pagerank_ranking(marriage_graph, node_type=node_type)})


@app.route('/api/graph/centrality')
def graph_centrality():
    if marriage_graph is None:
        return _graph_not_populated()
    node_type = request.args.get('type')
    return jsonify({'populated': True, 'ranking': centrality_ranking(marriage_graph, node_type=node_type)})


@app.route('/api/graph/communities')
def graph_communities():
    if marriage_graph is None:
        return _graph_not_populated()
    return jsonify({'populated': True, 'communities': detect_communities(marriage_graph)})


@app.route('/api/graph/connected-components')
def graph_connected_components():
    if marriage_graph is None:
        return _graph_not_populated()
    return jsonify({'populated': True, 'components': connected_components_summary(marriage_graph)})


@app.route('/api/graph/similarity')
def graph_similarity():
    if marriage_graph is None:
        return _graph_not_populated()
    node_type = request.args.get('type', 'Channel')
    edge_type = 'SPECIALIZES_IN' if node_type == 'Channel' else 'INTERESTED_IN'
    return jsonify({'populated': True, 'pairs': similar_nodes(marriage_graph, node_type, edge_type)})


@app.route('/api/graph/cooccurrence')
def graph_cooccurrence():
    if marriage_graph is None:
        return _graph_not_populated()
    return jsonify({'populated': True, 'pairs': topic_cooccurrence_ranking(marriage_graph)})


@app.route('/api/graph/shortest-path')
def graph_shortest_path():
    if marriage_graph is None:
        return _graph_not_populated()
    source, target = request.args.get('from'), request.args.get('to')
    if not source or not target:
        return jsonify({'populated': True, 'path': None, 'error': 'Provide from and to node ids.'})
    path = shortest_path_between(marriage_graph, source, target)
    return jsonify({'populated': True, 'path': path})


@app.route('/api/graph/query')
def graph_query():
    if marriage_graph is None:
        return _graph_not_populated()
    question = request.args.get('q', '')
    G = marriage_graph

    video_topic_weight = [
        {'video_title': G.nodes[v]['label'], 'topic': G.nodes[t]['label'], 'weight': data.get('weight', 1)}
        for v, t, data in G.edges(data=True)
        if data.get('type') == 'DISCUSSES'
    ]
    user_topic_weight = [
        {'user': G.nodes[u]['label'], 'topic': G.nodes[t]['label'], 'weight': data.get('weight', 1)}
        for u, t, data in G.edges(data=True)
        if data.get('type') == 'INTERESTED_IN'
    ]
    channel_specialization = [
        {'title': G.nodes[c]['label'], 'top_topic': max(
            [(t, d.get('weight', 0)) for _, t, d in G.out_edges(c, data=True) if d.get('type') == 'SPECIALIZES_IN'],
            key=lambda x: x[1], default=(None, 0),
        )[0], 'top_topic_share': round(max(
            [d.get('weight', 0) for _, t, d in G.out_edges(c, data=True) if d.get('type') == 'SPECIALIZES_IN'],
            default=0,
        ) * 100, 1), 'marriage_comments': _graph_channel_comment_counts.get(c.removeprefix('channel:'), 0)}
        for c in G.nodes if G.nodes[c].get('type') == 'Channel'
    ]
    cooccurrence = topic_cooccurrence_ranking(G)
    clusters_response = marriage_questions()
    clusters_data = clusters_response.get_json()
    top_cluster = clusters_data['clusters'][0] if clusters_data.get('populated') and clusters_data.get('clusters') else None
    rec_response = marriage_recommendations()
    rec_data = rec_response.get_json().get('recommendation')

    result = answer_query(
        question,
        topic_signals=_graph_topic_signals,
        video_topic_weight=video_topic_weight,
        user_topic_weight=user_topic_weight,
        channel_specialization=channel_specialization,
        cooccurrence=cooccurrence,
        top_cluster=top_cluster,
        recommendation=rec_data,
    )
    return jsonify({'populated': True, 'question': question, **result})


@app.route('/api/marriage/trends')
def marriage_trends():
    df = _load_marriage_df()
    if df.empty:
        return _not_populated()
    dated = df.dropna(subset=['published_at'])
    weekly = dated.set_index('published_at').resample('W').size()
    monthly = dated.set_index('published_at').resample('ME').size()
    quarterly = dated.set_index('published_at').resample('QE').size()

    signals = _topic_signals(df)
    emerging = sorted([r for r in signals if r['growth'] > 1.2], key=lambda r: r['growth'], reverse=True)[:5]
    declining = sorted([r for r in signals if r['growth'] < 0.8], key=lambda r: r['growth'])[:5]

    return jsonify({
        'populated': True,
        'weekly': [{'period': str(k.date()), 'count': int(v)} for k, v in weekly.items() if v > 0],
        'monthly': [{'period': str(k.date()), 'count': int(v)} for k, v in monthly.items() if v > 0],
        'quarterly': [{'period': str(k.date()), 'count': int(v)} for k, v in quarterly.items() if v > 0],
        'emerging_topics': emerging,
        'declining_topics': declining,
    })


@app.route('/api/marriage/competitors')
def marriage_competitors():
    df = _load_marriage_df()
    if df.empty:
        return _not_populated()

    total_by_channel = comments_df.groupby('channel_ref').size().rename('total_comments')
    marriage_by_channel = df.groupby('channel_ref').size().rename('marriage_comments')
    avg_views = videos_df.groupby('channel_ref')['view_count'].mean().rename('avg_views')
    video_counts = videos_df.dropna(subset=['published_at']).groupby('channel_ref').agg(
        video_count=('video_id', 'count'),
        first_video=('published_at', 'min'),
        last_video=('published_at', 'max'),
    )
    video_counts['months_active'] = ((video_counts['last_video'] - video_counts['first_video']).dt.days / 30.44).clip(lower=1)
    video_counts['upload_frequency'] = (video_counts['video_count'] / video_counts['months_active']).round(2)

    # topic specialization: each channel's most common marriage topic + its share
    specialization = {}
    for channel_ref, group in df.groupby('channel_ref'):
        topic_counts = Counter()
        for topics in group['topic_list']:
            topic_counts.update(topics)
        if topic_counts:
            top_topic, top_count = topic_counts.most_common(1)[0]
            specialization[channel_ref] = {
                'top_topic': top_topic,
                'top_topic_share': round(top_count / sum(topic_counts.values()) * 100, 1),
            }

    merged = pd.concat([marriage_by_channel, total_by_channel], axis=1).dropna(subset=['marriage_comments'])
    merged = merged.join(video_counts[['upload_frequency']], how='left')
    merged = merged.join(avg_views, how='left')
    merged = merged.join(channels_df.set_index('reference')[['title']], how='left')
    merged['marriage_pct'] = (merged['marriage_comments'] / merged['total_comments'] * 100).round(2)
    merged = merged.sort_values('marriage_pct', ascending=False).head(15).reset_index()
    merged['top_topic'] = merged['channel_ref'].map(lambda r: specialization.get(r, {}).get('top_topic'))
    merged['top_topic_share'] = merged['channel_ref'].map(lambda r: specialization.get(r, {}).get('top_topic_share'))

    # audience overlap: Jaccard similarity of commenter sets, top channels by marriage volume
    top_refs = merged['channel_ref'].head(8).tolist()
    commenter_sets = {
        ref: set(df[df['channel_ref'] == ref]['author_name'].dropna())
        for ref in top_refs
    }
    overlap_pairs = []
    for i, a in enumerate(top_refs):
        for b in top_refs[i + 1:]:
            set_a, set_b = commenter_sets[a], commenter_sets[b]
            if not set_a or not set_b:
                continue
            jaccard = len(set_a & set_b) / len(set_a | set_b)
            if jaccard > 0:
                overlap_pairs.append({
                    'channel_a': channel_title(a), 'channel_b': channel_title(b), 'overlap': round(jaccard, 3),
                })
    overlap_pairs.sort(key=lambda r: r['overlap'], reverse=True)

    channel_cols = merged[[
        'title', 'marriage_comments', 'marriage_pct', 'avg_views', 'upload_frequency', 'top_topic', 'top_topic_share',
    ]].fillna({
        'title': 'Unknown', 'marriage_comments': 0, 'marriage_pct': 0, 'avg_views': 0,
        'upload_frequency': 0, 'top_topic': '-', 'top_topic_share': 0,
    })

    return jsonify({
        'populated': True,
        'channels': channel_cols.to_dict('records'),
        'audience_overlap': overlap_pairs[:10],
    })


MARRIAGE_CLUSTER_STOPWORDS = {
    'නම්', 'තියෙනවා', 'කරන්න', 'කියලා', 'එක', 'මම', 'ඔයා', 'ඒක', 'මේ', 'මට',
    'ඒවා', 'තමයි', 'තමා', 'නෑ', 'නැහැ', 'හින්ද', 'විදිහට', 'ගැන', 'දැන්',
    'දැනට', 'උනා', 'වෙනවා', 'කියන', 'තියෙන', 'ඉන්නේ', 'නේද', 'ඇති', 'තව',
}


@app.route('/api/marriage/questions')
def marriage_questions():
    df = _load_marriage_df()
    if df.empty or len(df) < 20:
        return _not_populated()

    texts = df['normalized_text'].fillna('')

    # char n-grams for clustering: robust to Sinhala's inflected word forms
    char_vectorizer = TfidfVectorizer(analyzer='char_wb', ngram_range=(2, 4), min_df=2, max_features=2000)
    X = char_vectorizer.fit_transform(texts)

    n_clusters = min(6, max(2, len(df) // 30))
    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    labels = kmeans.fit_predict(X)
    df = df.assign(cluster=labels)

    # word-level tokens for human-readable top terms per cluster
    word_vectorizer = TfidfVectorizer(token_pattern=r"[඀-෿a-zA-Z']+", min_df=2, max_features=1000)
    W = word_vectorizer.fit_transform(texts)
    word_terms = np.array(word_vectorizer.get_feature_names_out())

    clusters = []
    for c in range(n_clusters):
        member_idx = np.where(labels == c)[0]
        mean_weights = np.asarray(W[member_idx].mean(axis=0)).ravel()
        ranked = word_terms[np.argsort(mean_weights)[::-1]]
        top_terms = [t for t in ranked if len(t) > 1 and t.lower() not in MARRIAGE_CLUSTER_STOPWORDS][:6]
        examples = df.iloc[member_idx]['normalized_text'].head(3).tolist()
        clusters.append({
            'cluster': int(c),
            'size': int(len(member_idx)),
            'top_terms': top_terms,
            'example_comments': examples,
        })
    clusters.sort(key=lambda c: c['size'], reverse=True)

    return jsonify({'populated': True, 'clusters': clusters})


@app.route('/api/marriage/recommendations')
def marriage_recommendations():
    df = _load_marriage_df()
    if df.empty:
        return _not_populated()

    signals = _topic_signals(df)
    if not signals:
        return jsonify({'populated': True, 'recommendation': None, 'reason': 'Not enough marriage-topic signal yet.'})
    signals.sort(key=lambda r: r['mkgi'], reverse=True)
    top = signals[0]
    top_topic = top['topic']

    # viewer sentiment for this topic: share of comments (mentioning it) that are positive
    topic_mask = df['topic_list'].apply(lambda topics: top_topic in topics)
    topic_comments = df[topic_mask]
    sentiment_counts = topic_comments['sentiment'].value_counts()
    positive_ratio = float(sentiment_counts.get('positive', 0) / max(len(topic_comments), 1))

    anchor_word = TOPIC_ANCHORS[top_topic][0]
    candidate_title = f'2026 {anchor_word} ගැන ලග්න පලාපල සහ විවාහ යෝග'
    median_subs = float(videos_df['subscriber_count'].median())
    feat_row = pd.DataFrame([{'title': candidate_title, 'subscriber_count': median_subs}])
    predicted_views = int(np.expm1(_model.predict(build_title_features(feat_row))[0]))

    avg_intent_confidence = float(df['intent_confidence'].mean())
    confidence = round(min(
        (top['mkgi'] / (top['mkgi'] + 20)) * 0.5 + avg_intent_confidence * 0.3 + positive_ratio * 0.2,
        1.0,
    ), 2)

    return jsonify({
        'populated': True,
        'recommendation': {
            'suggested_title': candidate_title,
            'suggested_topic': top_topic,
            'reason': (
                f'"{top_topic}" ranks highest by Marriage Knowledge Gap Index ({top["mkgi"]}): '
                f'{top["demand"]} comment mentions vs {top["coverage"]} existing videos (gap {top["gap_score"]}), '
                f'{round((top["growth"] - 1) * 100)}% recent growth, competitor coverage is thin.'
            ),
            'expected_demand': top['demand'],
            'expected_views': predicted_views,
            'confidence': confidence,
        },
    })


def _load_horoscope_df():
    try:
        df = load_horoscope_requests()
    except Exception:
        return pd.DataFrame()
    if df.empty:
        return df
    df['published_at'] = pd.to_datetime(df['published_at'], errors='coerce')
    return df


def _horoscope_not_populated():
    return jsonify({
        'populated': False,
        'message': 'No horoscope analysis yet. Run: python run_horoscope_analysis.py',
    })


def _horoscope_topic_coverage():
    coverage = {}
    for req_type, anchors in HOROSCOPE_INTENT_ANCHORS.items():
        pattern = '|'.join(re.escape(a) for a in anchors)
        coverage[req_type] = int(videos_df['title'].fillna('').str.contains(pattern, case=False).sum())
    return coverage


def _horoscope_signals(df):
    has_dates = df['published_at'].notna().any()
    now = df['published_at'].max() if has_dates else pd.Timestamp.now()
    recent_cutoff = now - pd.Timedelta(days=30)
    prior_cutoff = now - pd.Timedelta(days=60)

    demand = df['request_type'].value_counts().to_dict()
    recent = df[df['published_at'] >= recent_cutoff]['request_type'].value_counts().to_dict()
    prior = df[(df['published_at'] >= prior_cutoff) & (df['published_at'] < recent_cutoff)]['request_type'].value_counts().to_dict()
    engagement = df.groupby('request_type')['like_count'].apply(lambda s: (1 + s.fillna(0)).mean()).to_dict()
    coverage = _horoscope_topic_coverage()

    rows = []
    for req_type in HOROSCOPE_INTENT_ANCHORS:
        d = demand.get(req_type, 0)
        if d == 0:
            continue
        c = coverage.get(req_type, 0)
        growth = round((recent.get(req_type, 0) + 1) / (prior.get(req_type, 0) + 1), 2)
        engagement_score = round(engagement.get(req_type, 1.0), 2)
        gap_score = round(d / max(c, 1), 2)
        mkgi = round((d * growth * engagement_score) / max(c, 1), 2)
        rows.append({
            'topic': req_type, 'demand': d, 'coverage': c, 'gap_score': gap_score,
            'growth': growth, 'engagement': engagement_score, 'mkgi': mkgi,
        })
    return rows


@app.route('/api/horoscope/demand')
def horoscope_demand():
    df = _load_horoscope_df()
    if df.empty:
        return _horoscope_not_populated()

    total_comments = int(len(comments_df))
    total_requests = int(len(df))

    by_channel = df.groupby('channel_ref').size().rename('requests').reset_index()
    by_channel = by_channel.merge(channels_df[['reference', 'title']], left_on='channel_ref', right_on='reference', how='left')
    by_channel = by_channel.sort_values('requests', ascending=False).head(20)

    has_dates = df['published_at'].notna().any()
    now = df['published_at'].max() if has_dates else pd.Timestamp.now()
    recent = df[df['published_at'] >= now - pd.Timedelta(days=30)]
    prior = df[(df['published_at'] >= now - pd.Timedelta(days=60)) & (df['published_at'] < now - pd.Timedelta(days=30))]
    growth_rate = round((len(recent) + 1) / (len(prior) + 1), 2)

    return jsonify({
        'populated': True,
        'total_comments': total_comments,
        'total_horoscope_requests': total_requests,
        'request_pct_overall': round(total_requests / total_comments * 100, 3),
        'unique_requesters': int(df['author_name'].nunique()),
        'videos_with_requests': int(df['video_id'].nunique()),
        'channels_with_requests': int(df['channel_ref'].nunique()),
        'demand_growth_rate': growth_rate,
        'channels': by_channel[['title', 'requests']].fillna({'title': 'Unknown'}).to_dict('records'),
    })


@app.route('/api/horoscope/topics')
def horoscope_topics():
    df = _load_horoscope_df()
    if df.empty:
        return _horoscope_not_populated()
    signals = _horoscope_signals(df)
    total = len(df)
    for r in signals:
        r['percentage'] = round(r['demand'] / total * 100, 2)
    signals.sort(key=lambda r: r['demand'], reverse=True)
    return jsonify({'populated': True, 'topics': signals})


@app.route('/api/horoscope/gaps')
def horoscope_gaps():
    df = _load_horoscope_df()
    if df.empty:
        return _horoscope_not_populated()
    rows = _horoscope_signals(df)
    rows.sort(key=lambda r: r['gap_score'], reverse=True)
    return jsonify({'populated': True, 'gaps': rows})


@app.route('/api/horoscope/entities')
def horoscope_entities():
    df = _load_horoscope_df()
    if df.empty:
        return _horoscope_not_populated()

    def counts(col):
        vc = df[col].dropna().value_counts()
        return [{'label': str(k), 'count': int(v)} for k, v in vc.items()][:15]

    structured = df[df['zodiac_sign'].notna() | df['birth_date'].notna()][
        ['normalized_text', 'zodiac_sign', 'birth_date', 'birth_time', 'nakshatra', 'gender', 'age']
    ].head(10).fillna('')

    return jsonify({
        'populated': True,
        'total_requests': int(len(df)),
        'zodiac_signs': counts('zodiac_sign'),
        'nakshatras': counts('nakshatra'),
        'genders': counts('gender'),
        'ages': counts('age'),
        'with_birth_date': int(df['birth_date'].notna().sum()),
        'with_birth_time': int(df['birth_time'].notna().sum()),
        'structured_examples': structured.to_dict('records'),
    })


@app.route('/api/horoscope/questions')
def horoscope_questions():
    df = _load_horoscope_df()
    if df.empty or len(df) < 20:
        return _horoscope_not_populated()

    texts = df['normalized_text'].fillna('')
    char_vectorizer = TfidfVectorizer(analyzer='char_wb', ngram_range=(2, 4), min_df=3, max_features=3000)
    X = char_vectorizer.fit_transform(texts)

    n_clusters = min(8, max(3, len(df) // 400))
    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    labels = kmeans.fit_predict(X)
    df = df.assign(cluster=labels)

    word_vectorizer = TfidfVectorizer(token_pattern=r"[඀-෿a-zA-Z']+", min_df=3, max_features=1500)
    W = word_vectorizer.fit_transform(texts)
    word_terms = np.array(word_vectorizer.get_feature_names_out())

    clusters = []
    for c in range(n_clusters):
        idx = np.where(labels == c)[0]
        mean_weights = np.asarray(W[idx].mean(axis=0)).ravel()
        ranked = word_terms[np.argsort(mean_weights)[::-1]]
        top_terms = [t for t in ranked if len(t) > 1 and t.lower() not in MARRIAGE_CLUSTER_STOPWORDS][:6]
        examples = df.iloc[idx]['normalized_text'].head(3).tolist()
        clusters.append({'cluster': int(c), 'size': int(len(idx)), 'top_terms': top_terms, 'example_comments': examples})
    clusters.sort(key=lambda c: c['size'], reverse=True)

    return jsonify({'populated': True, 'clusters': clusters})


@app.route('/api/horoscope/videos')
def horoscope_videos():
    df = _load_horoscope_df()
    if df.empty:
        return _horoscope_not_populated()

    total_by_video = comments_df.groupby('video_id').size().rename('total_comments')
    req_by_video = df.groupby('video_id').size().rename('requests')
    merged = pd.concat([req_by_video, total_by_video], axis=1).dropna(subset=['requests']).reset_index()
    merged = merged.merge(videos_df[['video_id', 'title', 'view_count', 'published_at']], on='video_id', how='left')
    merged['request_pct'] = (merged['requests'] / merged['total_comments'] * 100).round(2)
    merged = merged.sort_values('requests', ascending=False).head(20)
    merged['published_at'] = merged['published_at'].astype(str)

    return jsonify({
        'populated': True,
        'videos': merged[['title', 'requests', 'total_comments', 'request_pct', 'view_count', 'published_at']]
        .fillna(0).to_dict('records'),
    })


@app.route('/api/horoscope/viewer-profiles')
def horoscope_viewer_profiles():
    df = _load_horoscope_df()
    if df.empty:
        return _horoscope_not_populated()

    user_group = df.groupby('author_name').agg(
        total_requests=('comment_id', 'count'),
        distinct_topics=('request_type', 'nunique'),
        distinct_channels=('channel_ref', 'nunique'),
    ).reset_index()
    top_type_per_user = df.groupby('author_name')['request_type'].agg(lambda s: s.value_counts().idxmax())

    def to_records(sub_df, limit=15):
        sub_df = sub_df.head(limit).copy()
        sub_df['top_request_type'] = sub_df['author_name'].map(top_type_per_user)
        return sub_df.to_dict('records')

    returning = user_group[user_group['total_requests'] >= 2].sort_values('total_requests', ascending=False)
    multi_topic = user_group[user_group['distinct_topics'] >= 2].sort_values('distinct_topics', ascending=False)
    cross_channel = user_group[user_group['distinct_channels'] >= 2].sort_values('distinct_channels', ascending=False)

    return jsonify({
        'populated': True,
        'total_unique_users': int(user_group.shape[0]),
        'returning_commenters': int(len(returning)),
        'multi_topic_users': int(len(multi_topic)),
        'cross_channel_users': int(len(cross_channel)),
        'top_returning': to_records(returning),
        'top_multi_topic': to_records(multi_topic),
        'top_cross_channel': to_records(cross_channel),
    })


@app.route('/api/horoscope/graph')
def horoscope_graph():
    df = _load_horoscope_df()
    if df.empty:
        return _horoscope_not_populated()
    view = request.args.get('view', 'topic-network')
    graph_df = df.assign(topic_list=df['request_type'].apply(lambda t: [t] if t else []))
    G = build_marriage_graph(graph_df, videos_df, channels_df, min_user_comments=2)

    if view == 'channel-video-topic':
        top_channels = sorted(
            [n for n, d in G.nodes(data=True) if d.get('type') == 'Channel'],
            key=lambda n: G.out_degree(n), reverse=True,
        )[:12]
        nodes = set(top_channels)
        for c in top_channels:
            nodes.update(v for _, v in G.out_edges(c))
        for v in list(nodes):
            if G.nodes[v].get('type') == 'Video':
                nodes.update(t for _, t in G.out_edges(v) if G.nodes[t].get('type') == 'Topic')
    elif view == 'audience':
        users = [n for n, d in G.nodes(data=True) if d.get('type') == 'User']
        nodes = set(users)
        for u in users:
            nodes.update(t for _, t in G.out_edges(u) if G.nodes[t].get('type') == 'Topic')
    else:
        nodes = [n for n, d in G.nodes(data=True) if d.get('type') == 'Topic']

    return jsonify({'populated': True, **subgraph_to_json(G, nodes)})


@app.route('/api/horoscope/recommendations')
def horoscope_recommendations():
    df = _load_horoscope_df()
    if df.empty:
        return _horoscope_not_populated()

    signals = _horoscope_signals(df)
    if not signals:
        return jsonify({'populated': True, 'recommendation': None, 'reason': 'Not enough horoscope-request signal yet.'})
    signals.sort(key=lambda r: r['mkgi'], reverse=True)
    top = signals[0]
    topic = top['topic']

    anchor_word = HOROSCOPE_INTENT_ANCHORS.get(topic, [topic])[0]
    candidate_title = f'2026 {anchor_word} ගැන ලග්න පලාපල'
    median_subs = float(videos_df['subscriber_count'].median())
    feat_row = pd.DataFrame([{'title': candidate_title, 'subscriber_count': median_subs}])
    predicted_views = int(np.expm1(_model.predict(build_title_features(feat_row))[0]))

    topic_comments = df[df['request_type'] == topic]['normalized_text'].fillna('')
    keywords = []
    if len(topic_comments) >= 3:
        vec = TfidfVectorizer(token_pattern=r"[඀-෿a-zA-Z']+", min_df=1, max_features=200)
        Wt = vec.fit_transform(topic_comments)
        terms = np.array(vec.get_feature_names_out())
        mean_w = np.asarray(Wt.mean(axis=0)).ravel()
        keywords = [t for t in terms[np.argsort(mean_w)[::-1]] if len(t) > 1][:8]

    channel_refs = df[df['request_type'] == topic]['channel_ref'].dropna().unique().tolist()
    relevant_videos = videos_df[videos_df['channel_ref'].isin(channel_refs) & videos_df['published_at'].notna()]
    best_day, best_hour = None, None
    if len(relevant_videos) >= 10:
        rv = relevant_videos.copy()
        rv['dow'] = rv['published_at'].dt.day_name()
        rv['hour'] = rv['published_at'].dt.hour
        best_day = rv.groupby('dow')['view_count'].mean().idxmax()
        best_hour = int(rv.groupby('hour')['view_count'].mean().idxmax())

    avg_confidence = float(df['confidence'].mean())
    confidence = round(min((top['mkgi'] / (top['mkgi'] + 20)) * 0.6 + avg_confidence * 0.4, 1.0), 2)

    return jsonify({
        'populated': True,
        'recommendation': {
            'suggested_topic': topic,
            'suggested_title': candidate_title,
            'suggested_keywords': keywords,
            'best_publishing_day': best_day,
            'best_publishing_hour': best_hour,
            'reason': (
                f'"{topic}" ranks highest by demand score (MKGI {top["mkgi"]}): {top["demand"]} requests vs '
                f'{top["coverage"]} existing videos (gap {top["gap_score"]}), {round((top["growth"] - 1) * 100)}% recent growth.'
            ),
            'expected_demand': top['demand'],
            'expected_views': predicted_views,
            'confidence': confidence,
        },
    })


@app.route('/api/horoscope/dashboard')
def horoscope_dashboard():
    df = _load_horoscope_df()
    if df.empty:
        return _horoscope_not_populated()

    signals = _horoscope_signals(df)
    top_gap = max(signals, key=lambda r: r['gap_score']) if signals else None
    most_requested = sorted(signals, key=lambda r: r['demand'], reverse=True)[:5]

    return jsonify({
        'populated': True,
        'total_horoscope_requests': int(len(df)),
        'unique_requesters': int(df['author_name'].nunique()),
        'videos_satisfying_demand': int(df['video_id'].nunique()),
        'most_requested_topics': [{'topic': r['topic'], 'demand': r['demand']} for r in most_requested],
        'highest_gap_topic': top_gap,
    })


def _load_demographics_df():
    try:
        df = load_commenter_demographics()
    except Exception:
        return pd.DataFrame()
    return df


def _demographics_not_populated():
    return jsonify({
        'populated': False,
        'message': 'No demographic predictions yet. Run: python run_demographics_analysis.py',
    })


@app.route('/api/demographics/overview')
def demographics_overview():
    df = _load_demographics_df()
    if df.empty:
        return _demographics_not_populated()

    counts = df['predicted_gender'].value_counts()
    total = int(len(df))
    male = int(counts.get('Male', 0))
    female = int(counts.get('Female', 0))
    unknown = int(counts.get('Unknown', 0))

    known_confidence = df[df['predicted_gender'] != 'Unknown']['confidence'].mean()
    avg_confidence_known = round(float(known_confidence), 2) if pd.notna(known_confidence) else 0.0

    return jsonify({
        'populated': True,
        'disclaimer': 'Gender is predicted from name and self-identifying text signals, not verified. Aggregate research use only.',
        'total_commenters': total,
        'male_count': male,
        'female_count': female,
        'unknown_count': unknown,
        'male_pct': round(male / total * 100, 2),
        'female_pct': round(female / total * 100, 2),
        'unknown_pct': round(unknown / total * 100, 2),
        'avg_confidence_known': avg_confidence_known,
    })


@app.route('/api/demographics/topics')
def demographics_topics():
    demo_df = _load_demographics_df()
    if demo_df.empty:
        return _demographics_not_populated()
    gender_lookup = demo_df.set_index('author_name')['predicted_gender']

    marriage_topics = []
    try:
        marriage_df = load_marriage_comment_analysis()
    except Exception:
        marriage_df = pd.DataFrame()
    if not marriage_df.empty:
        marriage_df = marriage_df.copy()
        marriage_df['predicted_gender'] = marriage_df['author_name'].map(gender_lookup).fillna('Unknown')
        marriage_df['topic_list'] = marriage_df['marriage_topics'].fillna('').apply(lambda s: [t for t in s.split(',') if t])
        exploded = marriage_df.explode('topic_list').dropna(subset=['topic_list'])
        pivot = exploded.groupby(['topic_list', 'predicted_gender']).size().unstack(fill_value=0)
        for topic, row in pivot.iterrows():
            marriage_topics.append({
                'topic': topic,
                'male': int(row.get('Male', 0)),
                'female': int(row.get('Female', 0)),
                'unknown': int(row.get('Unknown', 0)),
            })
        marriage_topics.sort(key=lambda r: r['male'] + r['female'] + r['unknown'], reverse=True)

    horoscope_topics = []
    try:
        horo_df = load_horoscope_requests()
    except Exception:
        horo_df = pd.DataFrame()
    if not horo_df.empty:
        horo_df = horo_df.copy()
        horo_df['predicted_gender'] = horo_df['author_name'].map(gender_lookup).fillna('Unknown')
        pivot = horo_df.groupby(['request_type', 'predicted_gender']).size().unstack(fill_value=0)
        for topic, row in pivot.iterrows():
            horoscope_topics.append({
                'topic': topic,
                'male': int(row.get('Male', 0)),
                'female': int(row.get('Female', 0)),
                'unknown': int(row.get('Unknown', 0)),
            })
        horoscope_topics.sort(key=lambda r: r['male'] + r['female'] + r['unknown'], reverse=True)

    return jsonify({'populated': True, 'marriage_topics': marriage_topics, 'horoscope_topics': horoscope_topics})


@app.route('/api/demographics/channels')
def demographics_channels():
    demo_df = _load_demographics_df()
    if demo_df.empty:
        return _demographics_not_populated()
    gender_lookup = demo_df.set_index('author_name')['predicted_gender']

    per_channel_gender = comments_df.assign(predicted_gender=comments_df['author_name'].map(gender_lookup).fillna('Unknown'))
    pivot = per_channel_gender.groupby(['channel_ref', 'predicted_gender']).size().unstack(fill_value=0)

    def request_gender_counts(df, filter_col, filter_value):
        if df.empty:
            return {}
        sub = df[df[filter_col] == filter_value].copy()
        sub['predicted_gender'] = sub['author_name'].map(gender_lookup).fillna('Unknown')
        return sub.groupby(['channel_ref', 'predicted_gender']).size().unstack(fill_value=0)

    try:
        horo_df = load_horoscope_requests()
    except Exception:
        horo_df = pd.DataFrame()
    marriage_pivot = request_gender_counts(horo_df, 'request_type', 'Marriage Horoscope')
    career_pivot = request_gender_counts(horo_df, 'request_type', 'Career Horoscope')
    health_pivot = request_gender_counts(horo_df, 'request_type', 'Health Horoscope')

    rows = []
    for channel_ref, row in pivot.iterrows():
        rows.append({
            'title': channel_title(channel_ref),
            'male': int(row.get('Male', 0)),
            'female': int(row.get('Female', 0)),
            'unknown': int(row.get('Unknown', 0)),
            'marriage_requests_male': int(marriage_pivot.loc[channel_ref].get('Male', 0)) if channel_ref in marriage_pivot.index else 0,
            'marriage_requests_female': int(marriage_pivot.loc[channel_ref].get('Female', 0)) if channel_ref in marriage_pivot.index else 0,
            'career_requests_male': int(career_pivot.loc[channel_ref].get('Male', 0)) if channel_ref in career_pivot.index else 0,
            'career_requests_female': int(career_pivot.loc[channel_ref].get('Female', 0)) if channel_ref in career_pivot.index else 0,
            'health_requests_male': int(health_pivot.loc[channel_ref].get('Male', 0)) if channel_ref in health_pivot.index else 0,
            'health_requests_female': int(health_pivot.loc[channel_ref].get('Female', 0)) if channel_ref in health_pivot.index else 0,
        })
    rows.sort(key=lambda r: r['male'] + r['female'], reverse=True)

    return jsonify({'populated': True, 'channels': rows[:20]})


@app.route('/api/demographics/trends')
def demographics_trends():
    demo_df = _load_demographics_df()
    if demo_df.empty:
        return _demographics_not_populated()
    gender_lookup = demo_df.set_index('author_name')['predicted_gender']

    dated = comments_df.copy()
    dated['published_at'] = pd.to_datetime(dated['published_at'], errors='coerce')
    dated = dated[dated['published_at'].notna()]
    dated['predicted_gender'] = dated['author_name'].map(gender_lookup).fillna('Unknown')
    monthly = dated.set_index('published_at').groupby([pd.Grouper(freq='ME'), 'predicted_gender']).size().unstack(fill_value=0)
    weekly = dated.set_index('published_at').groupby([pd.Grouper(freq='W'), 'predicted_gender']).size().unstack(fill_value=0)

    def to_records(pivot):
        return [
            {'period': str(idx.date()), 'male': int(row.get('Male', 0)), 'female': int(row.get('Female', 0)), 'unknown': int(row.get('Unknown', 0))}
            for idx, row in pivot.iterrows()
            if row.sum() > 0
        ]

    return jsonify({'populated': True, 'monthly': to_records(monthly), 'weekly': to_records(weekly)})


MATCHMAKING_PATTERN = re.compile('|'.join(re.escape(t) for t in MATCHMAKING_TERMS), re.IGNORECASE)


def _load_all_dashboard_sources():
    try:
        horo_df = load_horoscope_requests()
        horo_df['published_at'] = pd.to_datetime(horo_df['published_at'], errors='coerce')
        # Precompute the dashboard display bucket once (vectorized) so every
        # dashboard endpoint agrees on the same category for the same row,
        # instead of each endpoint re-deriving it via a per-row .apply().
        horo_df['dashboard_bucket'] = horo_df['request_type'].map(INTENT_BUCKET_MAP).fillna('Other')
        is_other = horo_df['dashboard_bucket'] == 'Other'
        is_matchmaking = horo_df['normalized_text'].fillna('').str.contains(MATCHMAKING_PATTERN)
        horo_df.loc[is_other & is_matchmaking, 'dashboard_bucket'] = 'Matchmaking'
    except Exception:
        horo_df = pd.DataFrame()
    try:
        marriage_df = _load_marriage_df()
    except Exception:
        marriage_df = pd.DataFrame()
    try:
        demo_df = load_commenter_demographics()
    except Exception:
        demo_df = pd.DataFrame()
    try:
        analysis_df = load_comment_analysis()
    except Exception:
        analysis_df = pd.DataFrame()
    return horo_df, marriage_df, demo_df, analysis_df


def _dashboard_not_populated():
    return jsonify({
        'populated': False,
        'message': (
            'Run the analysis pipelines first: python run_horoscope_analysis.py, '
            'run_marriage_analysis.py, run_demographics_analysis.py, run_comment_analysis.py'
        ),
    })


@app.route('/api/dashboard/kpis')
def dashboard_kpis():
    horo_df, marriage_df, demo_df, _ = _load_all_dashboard_sources()

    total_matchmaking = int(comments_df['text'].fillna('').str.contains(MATCHMAKING_PATTERN).sum())
    gender_counts = demo_df['predicted_gender'].value_counts() if not demo_df.empty else pd.Series(dtype=int)

    high_intent_users = 0
    if not horo_df.empty:
        high_intent_users = int(horo_df[horo_df['confidence'] >= 0.6]['author_name'].nunique())

    content_gap_score = 0
    if not horo_df.empty:
        signals = _horoscope_signals(horo_df)
        if signals:
            content_gap_score = max(r['mkgi'] for r in signals)

    total_views = float(videos_df['view_count'].fillna(0).sum())
    total_comments = int(len(comments_df))

    return jsonify({
        'populated': True,
        'total_channels': int(len(channels_df)),
        'total_videos': int(len(videos_df)),
        'total_comments': total_comments,
        'total_horoscope_requests': int(len(horo_df)),
        'total_marriage_requests': int(len(marriage_df)),
        'total_matchmaking_requests': total_matchmaking,
        'high_intent_users': high_intent_users,
        'predicted_male': int(gender_counts.get('Male', 0)),
        'predicted_female': int(gender_counts.get('Female', 0)),
        'unknown_gender': int(gender_counts.get('Unknown', 0)),
        'avg_views_per_video': round(float(videos_df['view_count'].mean()), 0),
        'engagement_rate_pct': round(total_comments / max(total_views, 1) * 100, 3),
        'content_gap_score': round(content_gap_score, 2),
    })


@app.route('/api/dashboard/intent-distribution')
def dashboard_intent_distribution():
    horo_df, _, _, _ = _load_all_dashboard_sources()
    if horo_df.empty:
        return _dashboard_not_populated()

    counts = horo_df['dashboard_bucket'].value_counts()

    service_labels = {
        'Horoscope Reading': 'Horoscope Reading',
        'Matchmaking': 'Matchmaking',
        'Marriage': 'Marriage Prediction',
        'Career': 'Career Prediction',
        'Health': 'Health Prediction',
    }
    service_demand = [
        {'service': label, 'count': int(counts.get(bucket, 0))}
        for bucket, label in service_labels.items()
    ]

    return jsonify({
        'populated': True,
        'intent_distribution': [{'label': k, 'count': int(v)} for k, v in counts.items()],
        'service_demand': service_demand,
    })


@app.route('/api/dashboard/horoscope-monthly')
def dashboard_horoscope_monthly():
    horo_df, _, _, _ = _load_all_dashboard_sources()
    if horo_df.empty:
        return _dashboard_not_populated()
    dated = horo_df.dropna(subset=['published_at'])
    monthly = dated.set_index('published_at').resample('ME').size()
    return jsonify({
        'populated': True,
        'monthly': [{'period': str(k.date()), 'count': int(v)} for k, v in monthly.items() if v > 0],
    })


@app.route('/api/dashboard/birth-completeness')
def dashboard_birth_completeness():
    horo_df, _, _, _ = _load_all_dashboard_sources()
    if horo_df.empty:
        return _dashboard_not_populated()

    has_date = horo_df['birth_date'].notna()
    has_time = horo_df['birth_time'].notna()
    has_place = horo_df['birth_place'].notna()

    return jsonify({
        'populated': True,
        'categories': [
            {'label': 'Date + Time + Place', 'count': int((has_date & has_time & has_place).sum())},
            {'label': 'Date + Time', 'count': int((has_date & has_time & ~has_place).sum())},
            {'label': 'Birth Date Only', 'count': int((has_date & ~has_time).sum())},
            {'label': 'No Birth Details', 'count': int((~has_date).sum())},
        ],
        'note': 'birth_place extraction is not implemented (no reliable local pattern for place names) — that bucket will read 0.',
    })


@app.route('/api/dashboard/topic-trend')
def dashboard_topic_trend():
    horo_df, _, _, _ = _load_all_dashboard_sources()
    if horo_df.empty:
        return _dashboard_not_populated()

    dated = horo_df.dropna(subset=['published_at']).copy()
    dated['bucket'] = dated['dashboard_bucket'].replace({'Horoscope Reading': 'Horoscope'})
    dated = dated[dated['bucket'].isin(['Marriage', 'Career', 'Horoscope', 'Matchmaking'])]
    dated['month'] = dated['published_at'].dt.to_period('M').dt.to_timestamp()

    pivot = dated.groupby(['month', 'bucket']).size().unstack(fill_value=0)
    series = {
        category: [{'period': str(idx.date()), 'count': int(row[category])} for idx, row in pivot.iterrows() if category in row]
        for category in ['Marriage', 'Career', 'Horoscope', 'Matchmaking']
        if category in pivot.columns
    }
    return jsonify({'populated': True, 'series': series})


@app.route('/api/dashboard/channel-comparison')
def dashboard_channel_comparison():
    horo_df, marriage_df, _, _ = _load_all_dashboard_sources()

    horo_by_channel = horo_df.groupby('channel_ref').size() if not horo_df.empty else pd.Series(dtype=int)
    marriage_by_channel = marriage_df.groupby('channel_ref').size() if not marriage_df.empty else pd.Series(dtype=int)
    views_by_channel = videos_df.groupby('channel_ref')['view_count'].sum()

    rows = []
    for _, ch in channels_df.iterrows():
        ref = ch['reference']
        rows.append({
            'title': channel_title(ref, default=ref),
            'subscribers': safe_int(ch['subscriber_count']),
            'views': int(views_by_channel.get(ref, 0)),
            'horoscope_requests': int(horo_by_channel.get(ref, 0)),
            'marriage_requests': int(marriage_by_channel.get(ref, 0)),
        })
    rows.sort(key=lambda r: r['horoscope_requests'] + r['marriage_requests'], reverse=True)
    return jsonify({'populated': True, 'channels': rows[:15]})


@app.route('/api/dashboard/video-scatter')
def dashboard_video_scatter():
    horo_df, _, _, _ = _load_all_dashboard_sources()
    if horo_df.empty:
        return _dashboard_not_populated()

    req_by_video = horo_df.groupby('video_id').size().rename('horoscope_requests')
    merged = videos_df.set_index('video_id').join(req_by_video, how='inner').reset_index()
    merged = merged.sort_values('view_count', ascending=False).head(300)

    return jsonify({
        'populated': True,
        'videos': merged[['title', 'view_count', 'horoscope_requests']].fillna(0).to_dict('records'),
    })


@app.route('/api/dashboard/funnel')
def dashboard_funnel():
    horo_df, _, _, _ = _load_all_dashboard_sources()
    total_views = int(videos_df['view_count'].fillna(0).sum())
    total_comments = int(len(comments_df))
    total_requests = int(len(horo_df))
    high_intent = int(horo_df[horo_df['confidence'] >= 0.6]['author_name'].nunique()) if not horo_df.empty else 0

    # Illustrative conversion assumptions past "high intent" — no real website/CRM data exists locally.
    website_visitors = round(high_intent * 0.3)
    matchmaking_leads = round(website_visitors * 0.15)
    horoscope_customers = round(website_visitors * 0.10)

    return jsonify({
        'populated': True,
        'stages': [
            {'stage': 'Views', 'value': total_views, 'estimated': False},
            {'stage': 'Comments', 'value': total_comments, 'estimated': False},
            {'stage': 'Horoscope Requests', 'value': total_requests, 'estimated': False},
            {'stage': 'High Intent Users', 'value': high_intent, 'estimated': False},
            {'stage': 'Website Visitors', 'value': website_visitors, 'estimated': True},
            {'stage': 'Matchmaking Leads', 'value': matchmaking_leads, 'estimated': True},
            {'stage': 'Horoscope Customers', 'value': horoscope_customers, 'estimated': True},
        ],
        'note': 'Stages past "High Intent Users" are illustrative estimates (30%/15%/10% conversion assumptions) — no real website or CRM data is connected.',
    })


@app.route('/api/dashboard/heatmap')
def dashboard_heatmap():
    dated = comments_df.copy()
    dated['published_at'] = pd.to_datetime(dated['published_at'], errors='coerce')
    dated = dated[dated['published_at'].notna()]
    dated['dow'] = dated['published_at'].dt.day_name()
    dated['hour'] = dated['published_at'].dt.hour
    pivot = dated.groupby(['dow', 'hour']).size().unstack(fill_value=0)

    dow_order = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    cells = []
    for dow in dow_order:
        if dow not in pivot.index:
            continue
        for hour in range(24):
            cells.append({'day': dow, 'hour': hour, 'count': int(pivot.loc[dow].get(hour, 0))})

    return jsonify({'populated': True, 'cells': cells})


@app.route('/api/dashboard/word-cloud')
def dashboard_word_cloud():
    horo_df, marriage_df, _, _ = _load_all_dashboard_sources()
    texts = []
    if not horo_df.empty:
        texts.extend(horo_df['normalized_text'].fillna('').tolist())
    if not marriage_df.empty:
        texts.extend(marriage_df['normalized_text'].fillna('').tolist())
    if not texts:
        return _dashboard_not_populated()

    counter = Counter()
    for text in texts:
        for tok in tokenize(text):
            tok_l = tok.lower()
            if len(tok_l) < 3 or tok_l in STOPWORDS:
                continue
            counter[tok_l] += 1

    return jsonify({
        'populated': True,
        'words': [{'word': w, 'count': int(c)} for w, c in counter.most_common(60)],
    })


@app.route('/api/dashboard/opportunity-matrix')
def dashboard_opportunity_matrix():
    horo_df, marriage_df, _, _ = _load_all_dashboard_sources()
    signals = []
    if not horo_df.empty:
        signals.extend(_horoscope_signals(horo_df))
    if not marriage_df.empty:
        signals.extend(_topic_signals(marriage_df))
    if not signals:
        return _dashboard_not_populated()

    demands = sorted(r['demand'] for r in signals)
    coverages = sorted(r['coverage'] for r in signals)
    median_demand = demands[len(demands) // 2]
    median_coverage = coverages[len(coverages) // 2]

    def quadrant(demand, coverage):
        high_demand = demand >= median_demand
        high_supply = coverage >= median_coverage
        if high_demand and not high_supply:
            return 'High Demand / Low Supply'
        if high_demand and high_supply:
            return 'High Demand / High Supply'
        if not high_demand and high_supply:
            return 'Low Demand / High Supply'
        return 'Low Demand / Low Supply'

    rows = [
        {'topic': r['topic'], 'demand': r['demand'], 'coverage': r['coverage'], 'quadrant': quadrant(r['demand'], r['coverage'])}
        for r in signals
    ]
    return jsonify({
        'populated': True,
        'median_demand': median_demand,
        'median_coverage': median_coverage,
        'points': rows,
    })


@app.route('/api/dashboard/top-questions')
def dashboard_top_questions():
    horo_df, marriage_df, _, _ = _load_all_dashboard_sources()
    all_clusters = []
    for df, source in [(horo_df, 'horoscope'), (marriage_df, 'marriage')]:
        if df.empty or len(df) < 20:
            continue
        texts = df['normalized_text'].fillna('')
        char_vectorizer = TfidfVectorizer(analyzer='char_wb', ngram_range=(2, 4), min_df=3, max_features=3000)
        X = char_vectorizer.fit_transform(texts)
        n_clusters = min(6, max(2, len(df) // 300))
        kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
        labels = kmeans.fit_predict(X)

        word_vectorizer = TfidfVectorizer(token_pattern=r"[඀-෿a-zA-Z']+", min_df=3, max_features=1500)
        W = word_vectorizer.fit_transform(texts)
        word_terms = np.array(word_vectorizer.get_feature_names_out())

        for c in range(n_clusters):
            idx = np.where(labels == c)[0]
            mean_weights = np.asarray(W[idx].mean(axis=0)).ravel()
            ranked = word_terms[np.argsort(mean_weights)[::-1]]
            top_terms = [t for t in ranked if len(t) > 1 and t.lower() not in MARRIAGE_CLUSTER_STOPWORDS][:5]
            all_clusters.append({
                'source': source, 'size': int(len(idx)), 'top_terms': top_terms,
                'example': df.iloc[idx[0]]['normalized_text'] if len(idx) else '',
            })
    all_clusters.sort(key=lambda c: c['size'], reverse=True)
    return jsonify({'populated': True, 'questions': all_clusters[:20]})


@app.route('/api/dashboard/emotion-distribution')
def dashboard_emotion_distribution():
    _, _, _, analysis_df = _load_all_dashboard_sources()
    if analysis_df.empty:
        return _dashboard_not_populated()
    mapped = analysis_df['emotion'].map(lambda e: EMOTION_DISPLAY_MAP.get(e, 'Other'))
    counts = mapped.value_counts()
    return jsonify({'populated': True, 'emotions': [{'label': k, 'count': int(v)} for k, v in counts.items()]})


if __name__ == '__main__':
    app.run(port=8788, debug=False)
