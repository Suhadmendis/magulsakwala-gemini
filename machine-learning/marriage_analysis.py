import re

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.multiclass import OneVsRestClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import MultiLabelBinarizer

from marriage_lexicons import DEFAULT_INTENT, INTENT_ANCHORS, MARRIAGE_FILTER_TERMS, TOPIC_ANCHORS

MARRIAGE_FILTER_PATTERN = re.compile('|'.join(re.escape(t) for t in MARRIAGE_FILTER_TERMS), re.IGNORECASE)


def is_marriage_related(text):
    return bool(text) and bool(MARRIAGE_FILTER_PATTERN.search(text))


def weak_label_intent(text):
    for label, anchors in INTENT_ANCHORS.items():
        if any(a in text for a in anchors):
            return label
    return DEFAULT_INTENT


def weak_label_topics(text):
    return [label for label, anchors in TOPIC_ANCHORS.items() if any(a in text for a in anchors)]


def make_text_pipeline(classifier):
    return Pipeline([
        ('tfidf', TfidfVectorizer(analyzer='char_wb', ngram_range=(2, 4), min_df=2)),
        ('clf', classifier),
    ])


def train_intent_classifier(texts, labels):
    pipeline = make_text_pipeline(LogisticRegression(max_iter=1000, class_weight='balanced'))
    pipeline.fit(texts, labels)
    return pipeline


def train_topic_classifier(texts, topic_lists):
    mlb = MultiLabelBinarizer()
    y = mlb.fit_transform(topic_lists)
    pipeline = make_text_pipeline(OneVsRestClassifier(LogisticRegression(max_iter=1000, class_weight='balanced')))
    pipeline.fit(texts, y)
    return pipeline, mlb
