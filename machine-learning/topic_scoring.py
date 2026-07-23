import math
from collections import defaultdict

from comment_analysis import classify_intent, normalize_text, score_sentiment, tokenize
from keywords import match_keywords


def wilson_lower_bound(positive, total, z=1.96):
    """Lower bound of the Wilson score confidence interval for a positive rate.

    Ranks a topic by how confident we are its true positive-reaction rate is
    high, not just its raw average — a topic with 2 comments (both positive)
    scores lower than one with 200 comments (90% positive), since the small
    sample could easily be a fluke. Standard technique for ranking by
    noisy rating/vote data (Reddit/Amazon-style "best" sort).
    """
    if total <= 0:
        return None
    phat = positive / total
    denom = 1 + z ** 2 / total
    center = phat + z ** 2 / (2 * total)
    margin = z * math.sqrt((phat * (1 - phat) + z ** 2 / (4 * total)) / total)
    return max(0.0, (center - margin) / denom)


def build_comment_index(comments_df):
    """Precompute sentiment/intent/zodiac-keyword signal for every comment once.

    Returns (records, keyword_groups):
    - records: list of {sentiment, intent, weight} for comments that mention
      at least one zodiac sign or planet (comments that don't can never match
      a topic, so they're dropped here to keep per-topic lookups small).
    - keyword_groups: keyword -> list of indices into `records`, so scoring a
      topic is just a set-union over its own keywords instead of a full scan.
    """
    keyword_groups = defaultdict(list)
    records = []
    for row in comments_df.itertuples(index=False):
        normalized = normalize_text(row.text or '')
        keywords = match_keywords(normalized)
        if not keywords:
            continue
        tokens = tokenize(normalized)
        sentiment, _ = score_sentiment(tokens)
        intent, _ = classify_intent(tokens)
        like_weight = 1.0 + math.log1p(max(row.like_count or 0, 0))
        idx = len(records)
        records.append({'sentiment': sentiment, 'intent': intent, 'weight': like_weight})
        for kw in keywords:
            keyword_groups[kw].append(idx)
    return records, keyword_groups


def score_topic(topic_text, category_text, records, keyword_groups, intent_boost=2.0):
    """Match a short_topics row to relevant local comments and score audience reception.

    Matching: comments that mention the same zodiac sign / planet as the
    topic (via the existing `keywords.match_keywords`, shared with
    comment_analysis.py so results are consistent across the codebase).
    Comments whose classified intent (career/marriage/health/...) also
    matches the topic's own intent are weighted more heavily, since they're
    more likely to be reacting to that specific angle rather than the
    zodiac sign in general.

    Returns None when there's no matching evidence (topic mentions no
    zodiac/planet keyword, or no comment does) — score/positive/negative
    are left NULL rather than fabricated.
    """
    normalized = normalize_text(f"{topic_text} {category_text or ''}")
    topic_keywords = match_keywords(normalized)
    if not topic_keywords:
        return None

    topic_intent, _ = classify_intent(tokenize(normalized))

    candidate_idx = set()
    for kw in topic_keywords:
        candidate_idx.update(keyword_groups.get(kw, []))
    if not candidate_idx:
        return None

    pos_weight = neg_weight = total_weight = 0.0
    for idx in candidate_idx:
        rec = records[idx]
        w = rec['weight']
        if topic_intent != 'other' and rec['intent'] == topic_intent:
            w *= intent_boost
        total_weight += w
        if rec['sentiment'] == 'positive':
            pos_weight += w
        elif rec['sentiment'] == 'negative':
            neg_weight += w

    if total_weight == 0:
        return None

    lower_bound = wilson_lower_bound(pos_weight, total_weight)
    return {
        'matched_comments': len(candidate_idx),
        'positive': round(100 * pos_weight / total_weight, 2),
        'negative': round(100 * neg_weight / total_weight, 2),
        'score': round(100 * lower_bound, 2),
    }
