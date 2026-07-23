from hashtag_lexicons import (
    BASE_TAGS,
    CATEGORY_TAGS,
    house_tag,
    nakshatra_tag,
    planet_tags,
    subtopic_tags,
    zodiac_tags,
)

MAX_TAGS = 14


def generate_hashtags(topic: str, category: str | None, lagna: str | None) -> str:
    tags = list(BASE_TAGS)
    tags += CATEGORY_TAGS.get(category, [])
    tags += zodiac_tags(lagna)
    if category == 'නැකත්':
        # Nakshatra Sinhala names are 2-3 chars and collide with common words
        # elsewhere (e.g. 'මක' inside 'කුමක්ද') — only trust this in the
        # නැකත් category, where every topic genuinely opens with the name.
        tags += nakshatra_tag(topic)
    tags += planet_tags(topic)
    tags += house_tag(topic)
    tags += subtopic_tags(topic)

    deduped = []
    for tag in tags:
        if tag not in deduped:
            deduped.append(tag)

    return ' '.join(deduped[:MAX_TAGS])
