"""Name and self-identifying-phrase lexicons for commenter gender inference.

These are heuristic, coverage-limited signals, not verified facts. See
Commenter_Demographic_Inference_Specification.md for the ethical framing:
predictions must always be labeled "Predicted", carry a confidence score,
and default to "Unknown" when evidence is weak.
"""

FEMALE_NAMES = {
    'achini', 'kumari', 'anoma', 'suneetha', 'priyangani', 'priyanthi', 'neranjalee',
    'irangani', 'lakmini', 'shyamalee', 'samanthi', 'nadeesha', 'kaushalya', 'ranjani',
    'chamari', 'dilrukshi', 'malani', 'sriyani', 'sandya', 'chandrika', 'kumudu',
    'nilmini', 'hemamali', 'iresha', 'madhavi', 'gayani', 'dulani', 'thilini',
    'chathurika', 'nayana', 'upeksha', 'oshadi', 'tharushi', 'nimasha', 'kavindi',
    'hansika', 'sachini', 'dinusha', 'harshani', 'geethika', 'wasana', 'chamila',
    'rashmi', 'kanchana', 'sewwandi', 'ramani', 'kusum', 'seela', 'seelawathi',
    'anusha', 'roshani', 'nirmala', 'sandamali', 'nadeeka', 'anjali', 'dilani',
    'mary', 'jennifer', 'linda', 'susan', 'sarah', 'jessica', 'emily', 'nimali',
}

MALE_NAMES = {
    'kasun', 'isuru', 'prasanna', 'andrew', 'lesly', 'chaminda', 'ruwan', 'sampath',
    'nuwan', 'chathura', 'dinesh', 'sanjeewa', 'rohan', 'saman', 'sunil', 'mahinda',
    'gamini', 'wasantha', 'ranjith', 'upul', 'priyantha', 'chandana', 'nishantha',
    'lakshan', 'dilshan', 'thilina', 'mihiran', 'harsha', 'viraj', 'kithsiri',
    'sarath', 'nimal', 'ajith', 'susantha', 'jayantha', 'wimal', 'lalith', 'chinthaka',
    'malinda', 'roshan', 'buddhika', 'sanjaya', 'chamara', 'damith', 'indika',
    'kapila', 'ranga', 'shan', 'praveen', 'akila', 'sameera', 'dhanushka', 'keerthi',
    'james', 'john', 'michael', 'david', 'robert', 'anton', 'jude', 'nalin',
}

# self-identifying phrases: the commenter refers to their own family role or spouse
FEMALE_SELF_ID_PHRASES = [
    'my husband', 'as a mother', 'මගේ ස්වාමිපුරුෂයා', 'මගේ මහත්තයා', 'මගේ සැමියා',
    'අම්මා කෙනෙක් විදිහට', 'මම අම්මා කෙනෙක්', 'මගේ ස්වාමියා',
]

MALE_SELF_ID_PHRASES = [
    'my wife', 'as a father', 'මගේ බිරිඳ', 'මගේ භාර්යාව', 'මගේ වයිෆ්',
    'තාත්තා කෙනෙක් විදිහට', 'මම තාත්තා කෙනෙක්', 'මම පිරිමි කෙනෙක්',
]
