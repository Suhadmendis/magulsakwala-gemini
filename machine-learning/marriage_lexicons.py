MARRIAGE_FILTER_TERMS = [
    'විවාහ', 'මගුල', 'කසාද', 'kasada', 'vivaha', 'marriage', 'wedding', 'poruwa',
    'ගැලපීම', 'දික්කසාද', 'divorce', 'ආදර විවාහ', 'love marriage', 'jodu',
]

INTENT_ANCHORS = {
    'Marriage Prediction': ['පලාපල', 'prediction', 'කුමක් වේවිද', 'කියන්න', 'දැනගන්න', 'future'],
    'Marriage Delay': ['ප්‍රමාද', 'pramada', 'late marriage', 'ප��ාද', 'delay', 'ප්‍රමාදයි'],
    'Love Marriage': ['ආදර විවාහ', 'love marriage', 'පේම විවාහ', 'ආදරයෙන් විවාහ'],
    'Arranged Marriage': ['ගිවිසගත් විවාහ', 'arranged marriage', 'දෙමව්පියන් තෝරපු', 'ප්‍රස්තුත විවාහ'],
    'Divorce': ['දික්කසාද', 'divorce', 'වෙන්වීම', 'වෙන් වෙනවා', 'වෙන්වෙලා'],
    'Relationship Advice': ['උපදෙස්', 'advice', 'සම්බන්ධතාව', 'relationship', 'කරදර විසඳ'],
    'Marriage Inquiry': ['කවදද', 'කවදාද', 'when will i', 'මට විවාහ', 'මගේ විවාහ', 'monawada'],
}
DEFAULT_INTENT = 'Not Marriage Related'

TOPIC_ANCHORS = {
    'Late Marriage': ['ප්‍රමාද', 'late marriage', 'pramada'],
    'Marriage Timing': ['කවදද', 'කවදාද', 'when', 'කාලය', 'මාසය'],
    'Foreign Marriage': ['විදේශ', 'foreign', 'පිටරට', 'abroad'],
    'Love Marriage': ['ආදර විවාහ', 'love marriage', 'පේම විවාහ'],
    'Arranged Marriage': ['ගිවිසගත් විවාහ', 'arranged marriage'],
    'Second Marriage': ['දෙවන විවාහ', 'second marriage', 'නැවත විවාහ'],
    'Marriage Obstacles': ['බාධා', 'obstacle', 'අවහිර', 'කරදර'],
    'Astrology Remedies': ['පිළියම', 'remedy', 'දෝෂ නිවාරණ', 'දාන', 'පින්කම'],
    'Divorce': ['දික්කසාද', 'divorce', 'වෙන්වීම'],
    'Partner Characteristics': ['ගුණාංග', 'partner', 'සහකරු', 'සහකාරිය', 'ගති ගුණ', 'characteristics', 'ලක්ෂණ'],
}
