import re

from horoscope_lexicons import (
    DEFAULT_INTENT,
    GENDER_TERMS,
    HOROSCOPE_REQUEST_TERMS,
    INTENT_ANCHORS,
    NAKSHATRA_NAMES,
    ZODIAC_SIGNS,
)

HOROSCOPE_REQUEST_PATTERN = re.compile('|'.join(re.escape(t) for t in HOROSCOPE_REQUEST_TERMS), re.IGNORECASE)

DATE_PATTERN = re.compile(r'\b(\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4})\b')
TIME_PATTERN = re.compile(r'\b(\d{1,2}[:.]\d{2}\s?(?:am|pm|AM|PM)?)\b')
AGE_PATTERN = re.compile(r'(\d{1,2})\s?(?:අවුරුද්ද|වයස|years old|yrs|වයසේ)', re.IGNORECASE)


def is_horoscope_request(text):
    return bool(text) and bool(HOROSCOPE_REQUEST_PATTERN.search(text))


def weak_label_intent(text):
    for label, anchors in INTENT_ANCHORS.items():
        if any(a in text for a in anchors):
            return label
    return DEFAULT_INTENT


def extract_birth_date(text):
    m = DATE_PATTERN.search(text or '')
    return m.group(1) if m else None


def extract_birth_time(text):
    m = TIME_PATTERN.search(text or '')
    return m.group(1) if m else None


def extract_zodiac_sign(text):
    for sinhala, english in ZODIAC_SIGNS.items():
        if sinhala in (text or ''):
            return english
    return None


def extract_nakshatra(text):
    for name in NAKSHATRA_NAMES:
        if name in (text or ''):
            return name
    return None


def extract_gender(text):
    text = text or ''
    for gender, terms in GENDER_TERMS.items():
        if any(t in text for t in terms):
            return gender
    return None


def extract_age(text):
    m = AGE_PATTERN.search(text or '')
    return int(m.group(1)) if m else None


def extract_entities(text):
    return {
        'birth_date': extract_birth_date(text),
        'birth_time': extract_birth_time(text),
        'zodiac_sign': extract_zodiac_sign(text),
        'nakshatra': extract_nakshatra(text),
        'gender': extract_gender(text),
        'age': extract_age(text),
    }
