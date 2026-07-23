import re

from demographics_lexicons import (
    FEMALE_NAMES,
    FEMALE_SELF_ID_PHRASES,
    MALE_NAMES,
    MALE_SELF_ID_PHRASES,
)

MODEL_VERSION = 'v1-heuristic'

TRAILING_SUFFIX = re.compile(r'-[a-z0-9]+$', re.IGNORECASE)
TRAILING_DIGITS = re.compile(r'\d+$')
CAMEL_SPLIT = re.compile(r'(?<!^)(?=[A-Z])')


def extract_first_name(author_name):
    if not author_name:
        return None
    handle = author_name.lstrip('@')
    handle = TRAILING_SUFFIX.sub('', handle)
    handle = TRAILING_DIGITS.sub('', handle)
    if not handle:
        return None
    spaced = CAMEL_SPLIT.sub(' ', handle)
    tokens = [t for t in spaced.split() if t]
    return (tokens[0] if tokens else handle).lower()


def name_signal(first_name):
    """Returns (gender, confidence, evidence) or None."""
    if not first_name or len(first_name) < 3:
        return None
    if first_name in FEMALE_NAMES:
        return ('Female', 0.7, f'name matches "{first_name}"')
    if first_name in MALE_NAMES:
        return ('Male', 0.7, f'name matches "{first_name}"')

    # fall back to longest-prefix match for concatenated handles (e.g. "ahinsanadith7882")
    best_name, best_gender = None, None
    for name in FEMALE_NAMES:
        if len(name) >= 4 and first_name.startswith(name) and (best_name is None or len(name) > len(best_name)):
            best_name, best_gender = name, 'Female'
    for name in MALE_NAMES:
        if len(name) >= 4 and first_name.startswith(name) and (best_name is None or len(name) > len(best_name)):
            best_name, best_gender = name, 'Male'
    if best_name:
        return (best_gender, 0.45, f'handle starts with "{best_name}"')
    return None


def text_signal(texts):
    """Scans a commenter's comments for self-identifying phrases.

    Returns (gender, confidence, evidence) or None.
    """
    for text in texts:
        if not text:
            continue
        lowered = text.lower()
        for phrase in FEMALE_SELF_ID_PHRASES:
            if phrase in lowered or phrase in text:
                return ('Female', 0.85, f'said "{phrase}"')
        for phrase in MALE_SELF_ID_PHRASES:
            if phrase in lowered or phrase in text:
                return ('Male', 0.85, f'said "{phrase}"')
    return None


def ensemble_predict(name_sig, txt_sig, min_confidence=0.4):
    """Combines the name and text signals into a final prediction.

    Text (explicit self-identification) is weighted as stronger evidence
    than a name-based guess, per the spec's signal-priority framing.
    """
    evidence = []

    if txt_sig:
        gender, conf, ev = txt_sig
        evidence.append(f'text: {ev}')
        if name_sig and name_sig[0] == gender:
            conf = min(1.0, conf + 0.1)
            evidence.append(f'name: {name_sig[2]} (agrees)')
        elif name_sig:
            evidence.append(f'name: {name_sig[2]} (conflicts, text preferred)')
        predicted, confidence = gender, conf
    elif name_sig:
        gender, conf, ev = name_sig
        evidence.append(f'name: {ev}')
        predicted, confidence = gender, conf
    else:
        predicted, confidence = 'Unknown', 0.0

    if confidence < min_confidence:
        predicted = 'Unknown'

    return predicted, round(confidence, 2), '; '.join(evidence) if evidence else 'no signal'
