SINGLISH_MARKERS = {
    'sthuti', 'sthutui', 'sthutiyi', 'bohoma', 'oyage', 'obata', 'obathumata', 'mata',
    'karanawa', 'wenawa', 'kiyala', 'kiyanawa', 'hondai', 'hodai', 'hari', 'harida',
    'mokada', 'kohomada', 'ada', 'heta', 'maru', 'godak', 'ithin', 'danna', 'wage',
    'kiyanne', 'api', 'oyaa', 'umba', 'mama', 'thumata', 'penawa', 'ne', 'naa',
    'dෙන්න', 'apita', 'unta', 'eyata', 'ammata', 'thaththata', 'salli', 'poddak',
}

POSITIVE_WORDS = {
    # Sinhala script
    'ස්තුති', 'ස්තුතියි', 'ස්තුතිය', 'පිං', 'සුබ', 'ලස්සන', 'හොඳ', 'ජය', 'ආදරය',
    'සතුට', 'අගය', 'නියම', 'සත්‍ය', 'ඇත්ත', 'දීර්ඝායු',
    # Singlish
    'sthuti', 'sthutui', 'sthutiyi', 'bohoma', 'pin', 'hondai', 'hodai', 'niyamai',
    'lassana', 'jaya', 'adaraya', 'sathutui', 'ammai', 'supiri',
    # English
    'thanks', 'thank', 'great', 'good', 'love', 'wonderful', 'amazing', 'excellent',
    'best', 'beautiful', 'true', 'correct', 'accurate', 'nice', 'perfect',
}

NEGATIVE_WORDS = {
    # Sinhala script
    'නරක', 'බොරු', 'වැරදි', 'පිස්සු', 'ගොන්', 'මෝඩ', 'පව්', 'අපරාධ', 'තරහ',
    # Singlish
    'naraka', 'boru', 'waradi', 'pissu', 'modaya', 'gon', 'pissek', 'kaley',
    # English
    'fake', 'wrong', 'bad', 'hate', 'waste', 'stupid', 'idiot', 'liar', 'nonsense',
    'rubbish', 'scam', 'garbage',
}

EMOJI_EMOTION = {
    'gratitude': ['🙏'],
    'joy': ['😂', '😊', '🎉', '❤', '😍', '👍', '🥳', '😁'],
    'sadness': ['😢', '😭', '💔'],
    'anger': ['😡', '🤬', '😠'],
    'fear': ['😨', '😱'],
    'hope': ['🤞', '🙌'],
    'curiosity': ['🤔'],
}

EMOTION_WORDS = {
    'gratitude': {'sthuti', 'ස්තුති', 'thank', 'ස්තුතියි', 'pin', 'පිං'},
    'joy': {'niyamai', 'wow', 'සතුට', 'ලස්සන', 'supiri'},
    'sadness': {'duk', 'dukai', 'දුක', 'දුකයි'},
    'anger': {'තරහ', 'harak', 'kaley', 'තරහයි'},
    'fear': {'baya', 'බය', 'බයයි'},
    'hope': {'hope', 'බලාපොරොත්තුව', 'පොරොත්තුව', 'ආශාව', 'ashawa'},
    'anxiety': {'tension', 'tensioned', 'anxious', 'කනගාටුව', 'කරදරයි', 'worried', 'worry'},
    'curiosity': {'monawada', 'මොකක්ද', 'curious', 'දැනගන්න', 'kohomada'},
}

TOXICITY_WORDS = {
    'gon', 'modaya', 'pissek', 'harak', 'ballo', 'ballek', 'kaley', 'pakaya',
    'ගොන්', 'මෝඩ', 'පිස්සු', 'හරක්', 'බල්ලෝ', 'පකයා',
}

PROFANITY_WORDS = {
    'pakaya', 'kaley', 'harak', 'ballo', 'පකයා', 'හරක්', 'බල්ලෝ',
}

INTENT_KEYWORDS = {
    'marriage': {'විවාහ', 'මගුල', 'marriage', 'kasada', 'vivaha', 'husband', 'wife', 'poruwa', 'wedding'},
    'health': {'සෞඛ්‍ය', 'ලෙඩ', 'අසනීප', 'health', 'asaneepa', 'leda', 'roga', 'රෝගය', 'sickness'},
    'career': {'රැකියා', 'රස්සාව', 'job', 'career', 'riyawa', 'රස්සාවක්', 'promotion', 'රැකියාවක්'},
    'finance': {'මුදල්', 'සල්ලි', 'ධනය', 'money', 'salli', 'dhanaya', 'loan', 'ණය', 'wealth', 'income'},
    'spiritual': {'ධර්ම', 'භාවනා', 'පින්', 'karma', 'budu', 'bawana', 'ධාර්මික', 'buddhism', 'dharma'},
    'complaint': {'boru', 'waradi', 'fake', 'pissu', 'complaint', 'පැමිණිලි', 'scam', 'wrong'},
    'politics': {'npp', 'anura', 'ජනාධිපති', 'මැතිවරණ', 'election', 'politics', 'පක්ෂ', 'ආණ්ඩුව', 'vote', 'jvp'},
    'religion': {'budu', 'තෙරුවන්', 'saranai', 'දහම', 'buddha', 'allah', 'jesus', 'දෙවියන්', 'pinkama'},
    'humor': {'funny', 'hasa', 'wed', 'හාස්‍ය', 'joke', 'lol'},
    'praise': {'thanks', 'niyamai', 'ස්තුති', 'appreciate', 'godak watinawa', 'thumaya'},
}

SINHALA_RANGE = ('඀', '෿')
