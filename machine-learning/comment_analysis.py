import html
import re

from lexicons import (
    EMOJI_EMOTION,
    EMOTION_WORDS,
    INTENT_KEYWORDS,
    NEGATIVE_WORDS,
    POSITIVE_WORDS,
    PROFANITY_WORDS,
    SINGLISH_MARKERS,
    TOXICITY_WORDS,
)

URL_PATTERN = re.compile(r'https?://\S+|www\.\S+')
SPAM_PATTERNS = re.compile(
    r'https?://|www\.|t\.me/|subscribe my|follow me|dm me|whatsapp|\+94\d{9}|\d{9,}',
    re.IGNORECASE,
)
SINHALA_PATTERN = re.compile(r'[඀-෿]')
WORD_PATTERN = re.compile(r"[඀-෿a-zA-Z']+")


def normalize_text(text):
    if not text:
        return ''
    text = html.unescape(text)
    text = re.sub(r'<br\s*/?>', ' ', text, flags=re.IGNORECASE)
    text = re.sub(r'<[^>]+>', ' ', text)
    text = URL_PATTERN.sub(' ', text)
    text = re.sub(r'(.)\1{3,}', r'\1\1\1', text)  # collapse long repeats (soooooo -> sooo)
    text = re.sub(r'\s+', ' ', text).strip()
    return text


def tokenize(text):
    return [t.lower() for t in WORD_PATTERN.findall(text or '')]


def detect_language(text):
    if not text:
        return 'unknown'
    sinhala_chars = len(SINHALA_PATTERN.findall(text))
    if sinhala_chars > 0:
        return 'si'
    tokens = set(tokenize(text))
    if tokens & SINGLISH_MARKERS:
        return 'singlish'
    if tokens:
        return 'en'
    return 'unknown'


def score_sentiment(tokens):
    pos = sum(1 for t in tokens if t in POSITIVE_WORDS)
    neg = sum(1 for t in tokens if t in NEGATIVE_WORDS)
    score = pos - neg
    if score > 0:
        label = 'positive'
    elif score < 0:
        label = 'negative'
    else:
        label = 'neutral'
    return label, score


def classify_emotion(text, tokens):
    for emotion, emojis in EMOJI_EMOTION.items():
        if any(e in text for e in emojis):
            return emotion
    for emotion, words in EMOTION_WORDS.items():
        if any(t in words for t in tokens):
            return emotion
    return 'neutral'


def classify_intent(tokens):
    token_set = set(tokens)
    best_intent, best_count = 'other', 0
    for intent, keywords in INTENT_KEYWORDS.items():
        count = len(token_set & keywords)
        if count > best_count:
            best_intent, best_count = intent, count
    confidence = min(best_count / 3, 1.0) if best_count else 0.0
    return best_intent, round(confidence, 2)


def toxicity_score(tokens):
    if not tokens:
        return 0.0
    hits = sum(1 for t in tokens if t in TOXICITY_WORDS)
    return round(min(hits / max(len(tokens), 1) * 4, 1.0), 2)


def profanity_score(tokens):
    if not tokens:
        return 0.0
    hits = sum(1 for t in tokens if t in PROFANITY_WORDS)
    return round(min(hits / max(len(tokens), 1) * 4, 1.0), 2)


def spam_score(raw_text):
    if not raw_text:
        return 0.0
    return 1.0 if SPAM_PATTERNS.search(raw_text) else 0.0


def extract_topics(tokens, keyword_matcher):
    return keyword_matcher(' '.join(tokens))


def analyze_comment(text, keyword_matcher):
    normalized = normalize_text(text)
    tokens = tokenize(normalized)
    language = detect_language(normalized)
    sentiment, sentiment_score = score_sentiment(tokens)
    emotion = classify_emotion(text or '', tokens)
    intent, intent_confidence = classify_intent(tokens)
    topics = extract_topics(tokens, keyword_matcher)
    return {
        'language': language,
        'normalized_text': normalized[:500],
        'sentiment': sentiment,
        'sentiment_score': sentiment_score,
        'emotion': emotion,
        'intent': intent,
        'intent_confidence': intent_confidence,
        'topics': ','.join(topics)[:500],
        'toxicity_score': toxicity_score(tokens),
        'profanity_score': profanity_score(tokens),
        'spam_score': spam_score(text or ''),
    }
