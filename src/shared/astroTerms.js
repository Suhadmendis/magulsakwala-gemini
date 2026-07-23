export const ASTRO_TERMS = [
  // planets (navagraha)
  'රවි',
  'සූර්ය',
  'චන්ද්ර',
  'සඳු',
  'සඳ',
  'කුජ',
  'අඟහරු',
  'බුධ',
  'ගුරු',
  'බ්‍රහස්පති',
  'සිකුරු',
  'ශුක්‍ර',
  'ශනි',
  'රාහු',
  'කේතු',
  // rashi (zodiac signs)
  'රාශි',
  'මේෂ',
  'වෘෂභ',
  'මිථුන',
  'කටක',
  'සිංහ',
  'කන්‍යා',
  'තුලා',
  'වෘශ්චික',
  'ධනු',
  'මකර',
  'කුම්භ',
  'මීන',
];

const TRIM_PATTERN = /^[\s"'“”‘’(),.:;!?—–-]+|[\s"'“”‘’(),.:;!?—–-]+$/g;

export function isAstroTerm(token) {
  const clean = token.replace(TRIM_PATTERN, '');
  if (!clean) return false;
  return ASTRO_TERMS.some((term) => clean === term || clean.startsWith(term));
}

export function tokenizeCaption(text) {
  return (text ?? '')
    .split(/(\s+)/)
    .filter((part) => part !== '')
    .map((part) => {
      const isSpace = /^\s+$/.test(part);
      return { text: part, isSpace, isSpecial: !isSpace && isAstroTerm(part) };
    });
}
