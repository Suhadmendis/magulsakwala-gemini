"""Rule-based natural-language query router for the marriage knowledge graph.

Not a generative model: it matches a question against a small set of intent
patterns and answers using the already-computed graph/topic aggregates. This
keeps "AI Queries" fully local (no external LLM calls).
"""
from marriage_lexicons import TOPIC_ANCHORS

KNOWN_TOPICS = list(TOPIC_ANCHORS.keys())


def _find_topic_in_query(q_lower):
    for topic in KNOWN_TOPICS:
        if topic.lower() in q_lower:
            return topic
    return None


def answer_query(question, *, topic_signals, video_topic_weight, user_topic_weight,
                  channel_specialization, cooccurrence, top_cluster, recommendation):
    q = question.lower().strip()

    if any(p in q for p in ['knowledge gap', 'biggest gap', 'largest gap']):
        if not topic_signals:
            return {'answer': 'No topic signal available yet.', 'data': None}
        top = max(topic_signals, key=lambda r: r['mkgi'])
        return {
            'answer': f'"{top["topic"]}" has the largest knowledge gap, MKGI score {top["mkgi"]} '
                      f'({top["demand"]} audience mentions vs {top["coverage"]} existing videos).',
            'data': top,
        }

    if 'unanswered' in q or ('top' in q and 'question' in q):
        if not top_cluster:
            return {'answer': 'No question clusters available yet.', 'data': None}
        return {
            'answer': f'The largest unaddressed question cluster ({top_cluster["size"]} comments) centers on: '
                      f'{", ".join(top_cluster["top_terms"][:4])}.',
            'data': top_cluster,
        }

    if 'dominate' in q or ('channel' in q and ('specializ' in q or 'cover' in q or 'lead' in q)):
        topic = _find_topic_in_query(q)
        matches = [c for c in channel_specialization if not topic or c.get('top_topic') == topic]
        matches.sort(key=lambda c: c.get('marriage_comments', 0), reverse=True)
        if not matches:
            return {'answer': f'No channel clearly dominates {topic or "marriage"} content yet.', 'data': None}
        top = matches[0]
        return {
            'answer': f'{top["title"]} dominates {topic or "marriage"} content '
                      f'({top.get("top_topic_share", 0)}% of their marriage comments on "{top.get("top_topic")}").',
            'data': top,
        }

    if 'next' in q and ('video' in q or 'cover' in q):
        if not recommendation:
            return {'answer': 'Not enough signal to recommend a next video yet.', 'data': None}
        return {'answer': f'Suggested next video: "{recommendation["suggested_title"]}" ({recommendation["suggested_topic"]}).', 'data': recommendation}

    if 'video' in q and ('answer' in q or 'about' in q or 'cover' in q):
        topic = _find_topic_in_query(q)
        if not topic:
            return {'answer': 'Name a marriage topic (e.g. "foreign marriage") to find videos answering it.', 'data': None}
        matches = [v for v in video_topic_weight if v['topic'] == topic]
        matches.sort(key=lambda v: v['weight'], reverse=True)
        if not matches:
            return {'answer': f'No videos found discussing "{topic}" in the marriage comment data.', 'data': None}
        top = matches[:5]
        return {
            'answer': f'Top videos discussing "{topic}": ' + '; '.join(v['video_title'] for v in top),
            'data': top,
        }

    if 'user' in q and 'interested' in q:
        topic = _find_topic_in_query(q)
        if not topic:
            return {'answer': 'Name a marriage topic to find interested users.', 'data': None}
        matches = [u for u in user_topic_weight if u['topic'] == topic]
        matches.sort(key=lambda u: u['weight'], reverse=True)
        if not matches:
            return {'answer': f'No users found repeatedly asking about "{topic}".', 'data': None}
        top = matches[:10]
        return {
            'answer': f'{len(matches)} users are interested in "{topic}", most active: ' + ', '.join(u['user'] for u in top[:5]),
            'data': top,
        }

    if 'together' in q or 'co-occur' in q or 'cooccur' in q:
        if not cooccurrence:
            return {'answer': 'No topic co-occurrence data yet.', 'data': None}
        top = cooccurrence[0]
        return {
            'answer': f'"{top["topic_a"]}" and "{top["topic_b"]}" occur together most often ({top["weight"]} shared comments).',
            'data': cooccurrence[:5],
        }

    if 'why' in q and 'recommend' in q:
        if not recommendation:
            return {'answer': 'No recommendation has been generated yet.', 'data': None}
        return {'answer': recommendation['reason'], 'data': recommendation}

    return {
        'answer': (
            "I can answer questions about: knowledge gaps, unanswered questions, which channels dominate a "
            "topic, which videos cover a topic, which users are interested in a topic, which topics co-occur, "
            "what the next video should cover, and why a recommendation was made."
        ),
        'data': None,
    }
