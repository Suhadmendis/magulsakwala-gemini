from horoscope_lexicons import ZODIAC_SIGNS, NAKSHATRA_NAMES

# Always-present tags for every row — the channel's niche.
BASE_TAGS = ['#SriLanka', '#VedicAstrology', '#Jyotisha', '#Horoscope']

CATEGORY_TAGS = {
    'ලග්න': ['#Lagna', '#Ascendant'],
    'නැකත්': ['#Nakshatra', '#BirthStar'],
    'ග්‍රහ': ['#Grahayo', '#Planets'],
    'පිළියම්': ['#AstrologyRemedy', '#DoshaParihara'],
    'ජීවිතය': ['#LifeAstrology'],
}

# Same ordering as horoscope_lexicons.NAKSHATRA_NAMES (standard 27-nakshatra sequence).
NAKSHATRA_EN = [
    'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu',
    'Pushya', 'Ashlesha', 'Magha', 'PurvaPhalguni', 'UttaraPhalguni', 'Hasta', 'Chitra',
    'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'PurvaAshadha', 'UttaraAshadha',
    'Shravana', 'Dhanishta', 'Shatabhisha', 'PurvaBhadrapada', 'UttaraBhadrapada', 'Revati',
]
NAKSHATRA_TO_EN = dict(zip(NAKSHATRA_NAMES, NAKSHATRA_EN))

PLANET_EN = {
    'රවි': 'Sun', 'සූර්ය': 'Sun',
    'චන්ද්‍ර': 'Moon', 'චන්ද්ර': 'Moon', 'සඳු': 'Moon',
    'කුජ': 'Mars', 'අඟහරු': 'Mars',
    'බුධ': 'Mercury',
    'ගුරු': 'Jupiter', 'බෘහස්පති': 'Jupiter',
    'ශුක්‍ර': 'Venus', 'ශුක්ර': 'Venus',
    'ශනි': 'Saturn',
    'රාහු': 'Rahu',
    'කේතු': 'Ketu',
}

# Sinhala substring -> hashtag(s). Checked in order against the raw topic text.
SUBTOPIC_TAGS = [
    (['ධන යෝග', 'ධනය', 'ධන වාසනාව', 'ධන '], ['#Wealth']),
    (['රැකියා', 'රස්සාව', 'ප්‍රමෝෂන'], ['#Career']),
    (['ව්‍යාපාර'], ['#Business']),
    (['විවාහ', 'කසාද', 'මගුල', 'පොරොන්දම්', 'ගණ පොරොන්දම'], ['#Marriage']),
    (['දික්කසාද'], ['#Divorce']),
    (['මුහුර්ත'], ['#Muhurtha']),
    (['සෞඛ්‍ය', 'සෞඛ්‍යය'], ['#Health']),
    (['අධ්‍යාපන'], ['#Education']),
    (['මැණික්'], ['#Gemstone']),
    (['විදේශ'], ['#ForeignTravel']),
    (['චරිත ලක්ෂණ', 'සැඟවුණු දක්ෂතා'], ['#Personality']),
    (['වර්ණ'], ['#LuckyColor']),
    (['අංක'], ['#LuckyNumber']),
    (['දෝෂ'], ['#Dosha']),
    (['දේවතා', 'වන්දනා', 'පින්කම', 'දානමය'], ['#DeityWorship']),
    (['දරු', 'දරුවන්', 'දරුවෙක්'], ['#ChildAstrology']),
    (['ආදර', 'ප්‍රේම'], ['#LoveLife']),
    (['මාරුව', 'මාරුවෙන්'], ['#PlanetTransit']),
    (['2026'], ['#2026']),
]


def zodiac_tags(lagna: str | None) -> list[str]:
    # pandas gives NaN (a float) for a SQL NULL, not None — reject anything non-string too.
    if not isinstance(lagna, str) or not lagna:
        return []
    tags = []
    for name in lagna.split(','):
        name = name.strip()
        english = ZODIAC_SIGNS.get(name)
        if english:
            tags.append(f'#{english}')
    return tags


def nakshatra_tag(topic: str) -> list[str]:
    for sinhala, english in NAKSHATRA_TO_EN.items():
        if sinhala in topic:
            return [f'#{english}Nakshatra']
    return []


def planet_tags(topic: str) -> list[str]:
    seen = []
    for sinhala, english in PLANET_EN.items():
        if sinhala in topic and english not in seen:
            seen.append(english)
    return [f'#{english}' for english in seen]


def house_tag(topic: str) -> list[str]:
    import re
    match = re.search(r'(\d{1,2})\s*වැනි\s*භාවය', topic)
    if match:
        return [f'#House{match.group(1)}']
    return []


def subtopic_tags(topic: str) -> list[str]:
    tags = []
    for needles, tag_list in SUBTOPIC_TAGS:
        if any(n in topic for n in needles):
            for tag in tag_list:
                if tag not in tags:
                    tags.append(tag)
    return tags
