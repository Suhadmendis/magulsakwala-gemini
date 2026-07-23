from itertools import combinations

import networkx as nx

from graph_builder import node_to_dict


def to_undirected_weighted(G):
    UG = nx.Graph()
    for n, data in G.nodes(data=True):
        UG.add_node(n, **data)
    for u, v, data in G.edges(data=True):
        w = data.get('weight', 1)
        if UG.has_edge(u, v):
            UG[u][v]['weight'] += w
        else:
            UG.add_edge(u, v, weight=w)
    return UG


def pagerank_ranking(G, node_type=None, top_n=20):
    scores = nx.pagerank(G, weight='weight')
    rows = [
        {**node_to_dict(G, n), 'score': round(score, 5)}
        for n, score in scores.items()
        if node_type is None or G.nodes[n].get('type') == node_type
    ]
    rows.sort(key=lambda r: r['score'], reverse=True)
    return rows[:top_n]


def centrality_ranking(G, node_type=None, top_n=20):
    UG = to_undirected_weighted(G)
    degree = nx.degree_centrality(UG)
    betweenness = nx.betweenness_centrality(UG, weight='weight', k=min(200, len(UG)) or None)
    rows = [
        {**node_to_dict(G, n), 'degree_centrality': round(degree.get(n, 0), 4),
         'betweenness_centrality': round(betweenness.get(n, 0), 4)}
        for n in G.nodes
        if node_type is None or G.nodes[n].get('type') == node_type
    ]
    rows.sort(key=lambda r: r['degree_centrality'], reverse=True)
    return rows[:top_n]


def detect_communities(G, top_n=10):
    UG = to_undirected_weighted(G)
    communities = nx.community.greedy_modularity_communities(UG, weight='weight')
    rows = []
    for i, community in enumerate(communities[:top_n]):
        members = [node_to_dict(G, n) for n in community]
        type_counts = {}
        for m in members:
            type_counts[m['type']] = type_counts.get(m['type'], 0) + 1
        rows.append({
            'community': i,
            'size': len(members),
            'type_breakdown': type_counts,
            'sample_members': members[:8],
        })
    return rows


def connected_components_summary(G):
    UG = to_undirected_weighted(G)
    components = list(nx.connected_components(UG))
    components.sort(key=len, reverse=True)
    return [
        {'component': i, 'size': len(c), 'sample_members': [node_to_dict(G, n) for n in list(c)[:6]]}
        for i, c in enumerate(components[:10])
    ]


def shortest_path_between(G, source, target):
    UG = to_undirected_weighted(G)
    try:
        path = nx.shortest_path(UG, source, target)
    except (nx.NetworkXNoPath, nx.NodeNotFound):
        return None
    return [node_to_dict(G, n) for n in path]


def _neighbor_set(G, node, edge_type):
    return {v for _, v, data in G.out_edges(node, data=True) if data.get('type') == edge_type}


def similar_nodes(G, node_type, edge_type, top_n=15):
    nodes = [n for n, d in G.nodes(data=True) if d.get('type') == node_type]
    neighbor_sets = {n: _neighbor_set(G, n, edge_type) for n in nodes}
    nodes = [n for n in nodes if neighbor_sets[n]]

    pairs = []
    for a, b in combinations(nodes, 2):
        set_a, set_b = neighbor_sets[a], neighbor_sets[b]
        union = set_a | set_b
        if not union:
            continue
        jaccard = len(set_a & set_b) / len(union)
        if jaccard > 0:
            pairs.append({
                'a': node_to_dict(G, a), 'b': node_to_dict(G, b), 'similarity': round(jaccard, 3),
            })
    pairs.sort(key=lambda r: r['similarity'], reverse=True)
    return pairs[:top_n]


def topic_cooccurrence_ranking(G, top_n=20):
    seen = set()
    rows = []
    for u, v, data in G.edges(data=True):
        if data.get('type') != 'RELATED_TO':
            continue
        key = tuple(sorted((u, v)))
        if key in seen:
            continue
        seen.add(key)
        rows.append({
            'topic_a': G.nodes[u]['label'], 'topic_b': G.nodes[v]['label'], 'weight': data.get('weight', 1),
        })
    rows.sort(key=lambda r: r['weight'], reverse=True)
    return rows[:top_n]
