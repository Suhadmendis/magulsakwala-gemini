MATCHMAKING_TERMS = [
    'ගැලපීම', 'ජොඩු ගැලපීම', 'jodu gæləpima', 'porondam', 'පොරොන්දම්', 'matchmaking',
    'match making', 'kendra gælapeema', 'compatibility',
]

# maps horoscope_requests.request_type -> the dashboard's 8 intent buckets
INTENT_BUCKET_MAP = {
    'Horoscope Check Request': 'Horoscope Reading',
    'Marriage Horoscope': 'Marriage',
    'Career Horoscope': 'Career',
    'Health Horoscope': 'Health',
    'Financial Horoscope': 'Finance',
    'Astrology Remedy': 'Remedies',
    'Child Horoscope': 'Other',
    'Relationship Advice': 'Other',
    'General Astrology': 'Other',
    'Other': 'Other',
}

# maps the source emotion labels (lexicons.py) -> the dashboard's requested categories
EMOTION_DISPLAY_MAP = {
    'gratitude': 'Gratitude',
    'joy': 'Happiness',
    'hope': 'Hope',
    'anxiety': 'Anxiety',
    'fear': 'Fear',
    'curiosity': 'Curiosity',
    'sadness': 'Anxiety',
    'anger': 'Anxiety',
    'neutral': 'Other',
}
