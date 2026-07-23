from collections import Counter

import networkx as nx
import pandas as pd


def _safe_int(value, default=0):
    """int() that doesn't raise on NaN (nullable DB columns load as float NaN)."""
    if value is None or pd.isna(value):
        return default
    return int(value)


def build_marriage_graph(marriage_df, videos_df, channels_df, min_user_comments=2):
    """Builds a typed multigraph of Channel/Video/Topic/User/Recommendation
    nodes from the marriage-related comment dataset, matching the entity
    and relationship model in Marriage_Knowledge_Graph_Specification.md.
    """
    G = nx.MultiDiGraph()

    channel_lookup = channels_df.set_index('reference')
    video_lookup = videos_df.set_index('video_id')

    relevant_channels = set(marriage_df['channel_ref'].dropna())
    for ref in relevant_channels:
        if ref not in channel_lookup.index:
            continue
        row = channel_lookup.loc[ref]
        G.add_node(f'channel:{ref}', type='Channel', label=str(row.get('title') or ref),
                   subscribers=_safe_int(row.get('subscriber_count')),
                   video_count=_safe_int(row.get('video_count')))

    relevant_videos = set(marriage_df['video_id'].dropna())
    for vid in relevant_videos:
        if vid not in video_lookup.index:
            continue
        row = video_lookup.loc[vid]
        G.add_node(f'video:{vid}', type='Video', label=str(row.get('title') or vid)[:80],
                   views=_safe_int(row.get('view_count')))
        channel_ref = row.get('channel_ref')
        if channel_ref in relevant_channels:
            G.add_edge(f'channel:{channel_ref}', f'video:{vid}', type='PUBLISHED')

    all_topics = set()
    for topics in marriage_df['topic_list']:
        all_topics.update(topics)
    for topic in all_topics:
        G.add_node(f'topic:{topic}', type='Topic', label=topic)

    user_counts = marriage_df['author_name'].value_counts()
    active_users = set(user_counts[user_counts >= min_user_comments].index)
    for user in active_users:
        if user:
            G.add_node(f'user:{user}', type='User', label=str(user))

    video_topic_weight = Counter()
    user_video_weight = Counter()
    user_topic_weight = Counter()
    topic_cooccurrence = Counter()
    channel_topic_count = Counter()

    for _, row in marriage_df.iterrows():
        vid, user, topics = row['video_id'], row.get('author_name'), row['topic_list']
        channel_ref = row.get('channel_ref')

        for t in topics:
            video_topic_weight[(vid, t)] += 1
            if channel_ref:
                channel_topic_count[(channel_ref, t)] += 1
            if user in active_users:
                user_topic_weight[(user, t)] += 1

        if user in active_users:
            user_video_weight[(user, vid)] += 1

        for i, t1 in enumerate(topics):
            for t2 in topics[i + 1:]:
                pair = tuple(sorted((t1, t2)))
                topic_cooccurrence[pair] += 1

    for (vid, topic), weight in video_topic_weight.items():
        if f'video:{vid}' in G and f'topic:{topic}' in G:
            G.add_edge(f'video:{vid}', f'topic:{topic}', type='DISCUSSES', weight=weight)

    for (user, vid), weight in user_video_weight.items():
        if f'user:{user}' in G and f'video:{vid}' in G:
            G.add_edge(f'user:{user}', f'video:{vid}', type='COMMENTS_ON', weight=weight)

    for (user, topic), weight in user_topic_weight.items():
        if f'user:{user}' in G and f'topic:{topic}' in G:
            G.add_edge(f'user:{user}', f'topic:{topic}', type='INTERESTED_IN', weight=weight)

    for (t1, t2), weight in topic_cooccurrence.items():
        G.add_edge(f'topic:{t1}', f'topic:{t2}', type='RELATED_TO', weight=weight)
        G.add_edge(f'topic:{t2}', f'topic:{t1}', type='RELATED_TO', weight=weight)

    channel_topic_totals = Counter()
    for (channel_ref, topic), count in channel_topic_count.items():
        channel_topic_totals[channel_ref] += count
    for (channel_ref, topic), count in channel_topic_count.items():
        share = count / max(channel_topic_totals[channel_ref], 1)
        if f'channel:{channel_ref}' in G and f'topic:{topic}' in G:
            G.add_edge(f'channel:{channel_ref}', f'topic:{topic}', type='SPECIALIZES_IN', weight=round(share, 3))

    return G


def add_recommendation_node(G, topic, suggested_title, confidence, estimated_views):
    G.add_node('recommendation:top', type='Recommendation', label=suggested_title,
               confidence=confidence, estimated_views=estimated_views)
    if f'topic:{topic}' in G:
        G.add_edge(f'topic:{topic}', 'recommendation:top', type='GENERATES')
    return G


def node_to_dict(G, node_id):
    data = G.nodes[node_id]
    return {'id': node_id, 'label': data.get('label', node_id), 'type': data.get('type', 'Unknown')}


def subgraph_to_json(G, node_ids):
    node_ids = set(node_ids)
    nodes = [node_to_dict(G, n) for n in node_ids if n in G]
    edges = []
    seen = set()
    for u, v, data in G.edges(node_ids, data=True):
        if u in node_ids and v in node_ids:
            key = (u, v, data.get('type'))
            if key in seen:
                continue
            seen.add(key)
            edges.append({'source': u, 'target': v, 'type': data.get('type'), 'weight': data.get('weight', 1)})
    return {'nodes': nodes, 'edges': edges}
