KEYWORDS = {
    'මේෂ (Aries)': ['මේෂ'],
    'වෘෂභ (Taurus)': ['වෘෂභ'],
    'මිථුන (Gemini)': ['මිථුන'],
    'කටක (Cancer)': ['කටක'],
    'සිංහ (Leo)': ['සිංහ'],
    'කන්‍යා (Virgo)': ['කන්‍යා', 'කන්යා'],
    'තුලා (Libra)': ['තුලා'],
    'වෘශ්චික (Scorpio)': ['වෘශ්චික'],
    'ධනු (Sagittarius)': ['ධනු'],
    'මකර (Capricorn)': ['මකර'],
    'කුම්භ (Aquarius)': ['කුම්භ'],
    'මීන (Pisces)': ['මීන'],
    'රවි/සූර්ය (Sun)': ['රවි', 'සූර්ය'],
    'චන්ද්ර (Moon)': ['චන්ද්ර', 'සඳු'],
    'කුජ (Mars)': ['කුජ', 'අඟහරු'],
    'බුධ (Mercury)': ['බුධ'],
    'ගුරු (Jupiter)': ['ගුරු', 'බෘහස්පති'],
    'ශුක්ර (Venus)': ['ශුක්‍ර', 'ශුක්ර'],
    'ශනි (Saturn)': ['ශනි'],
    'රාහු (Rahu)': ['රාහු'],
    'කේතු (Ketu)': ['කේතු'],
}


def match_keywords(text):
    if not text:
        return []
    return [label for label, subs in KEYWORDS.items() if any(s in text for s in subs)]
