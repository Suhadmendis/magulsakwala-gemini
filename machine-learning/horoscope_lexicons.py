HOROSCOPE_REQUEST_TERMS = [
    'ලග්නය', 'කේන්දරේ', 'රාශිය', 'පලාපල', 'check my horoscope', 'my zodiac',
    'my rashi', 'birth chart', 'kendra', 'මගේ ලග්නෙ', 'මගේ රාශි', 'මගේ නැකත',
    'mage lagna', 'mage rashi', 'kiyanna', 'මගේ කේන්දරය',
]

INTENT_ANCHORS = {
    'Marriage Horoscope': ['විවාහ', 'මගුල', 'කසාද', 'kasada', 'vivaha', 'marriage'],
    'Career Horoscope': ['රැකියා', 'රස්සාව', 'job', 'career', 'රජයේ රස්සාව', 'government job', 'ප්‍රමෝෂන'],
    'Health Horoscope': ['සෞඛ්‍ය', 'ලෙඩ', 'අසනීප', 'health', 'රෝගය', 'leda'],
    'Financial Horoscope': ['මුදල්', 'සල්ලි', 'ධනය', 'money', 'ණය', 'loan', 'wealth', 'salli'],
    'Child Horoscope': ['දරුවා', 'දරුවන්', 'පුතා', 'duwa', 'දුව', 'child', 'kids', 'දරු පලාපල'],
    'Relationship Advice': ['සම්බන්ධතාව', 'relationship', 'උපදෙස්', 'advice'],
    'Astrology Remedy': ['පිළියම', 'remedy', 'දාන', 'පින්කම', 'දෝෂ නිවාරණ'],
    'General Astrology': ['ග්‍රහ', 'astrology', 'ජ්‍යොතිෂ', 'planet', 'ග්‍රහයන්'],
    'Horoscope Check Request': ['ලග්නය කියන්න', 'මගේ ලග්නය', 'check my horoscope', 'read my horoscope',
                                 'kiyanna', 'මගේ කේන්දරේ', 'පලාපල කියන්න'],
}
DEFAULT_INTENT = 'Other'

# Includes both the ZWJ-conjunct and plain spellings of Virgo (කන්‍යා / කන්යා) —
# keep in sync with the Virgo entry in keywords.py's KEYWORDS, which already
# lists both variants.
ZODIAC_SIGNS = {
    'මේෂ': 'Aries', 'වෘෂභ': 'Taurus', 'මිථුන': 'Gemini', 'කටක': 'Cancer',
    'සිංහ': 'Leo', 'කන්‍යා': 'Virgo', 'කන්යා': 'Virgo', 'තුලා': 'Libra', 'වෘශ්චික': 'Scorpio',
    'ධනු': 'Sagittarius', 'මකර': 'Capricorn', 'කුම්භ': 'Aquarius', 'මීන': 'Pisces',
}

NAKSHATRA_NAMES = [
    'අස්විද', 'බෙරණ', 'කැති', 'රෙහෙණ', 'මුවසිරස', 'අද', 'පුනාවස', 'පුෂ',
    'අස්ලිස', 'මක', 'පුබ', 'උත්‍රා', 'හත', 'සිත', 'සා', 'විසා', 'අනුර',
    'දෙට', 'මුල', 'පුරාෂාඩ', 'උත්‍රාෂාඩ', 'අවිට', 'දනිට', 'සතබිස',
    'පුරෙටාසද', 'උත්‍රෙටාසද', 'රේවතී',
]

GENDER_TERMS = {
    'female': ['ගැහැණු', 'ස්ත්‍රී', 'female', 'girl', 'ගෑණු', 'kella'],
    'male': ['පිරිමි', 'පුරුෂ', 'male', 'boy', 'kolla'],
}
