const ZODIAC_SIGNS = [
  { slug: 'aries', label: 'Aries' },
  { slug: 'taurus', label: 'Taurus' },
  { slug: 'gemini', label: 'Gemini' },
  { slug: 'cancer', label: 'Cancer' },
  { slug: 'leo', label: 'Leo' },
  { slug: 'virgo', label: 'Virgo' },
  { slug: 'libra', label: 'Libra' },
  { slug: 'scorpio', label: 'Scorpio' },
  { slug: 'sagittarius', label: 'Sagittarius' },
  { slug: 'capricorn', label: 'Capricorn' },
  { slug: 'aquarius', label: 'Aquarius' },
  { slug: 'pisces', label: 'Pisces' },
];

const PLANETS = [
  { slug: 'sun', label: 'Sun' },
  { slug: 'moon', label: 'Moon' },
  { slug: 'mars', label: 'Mars' },
  { slug: 'mercury', label: 'Mercury' },
  { slug: 'jupiter', label: 'Jupiter' },
  { slug: 'venus', label: 'Venus' },
  { slug: 'saturn', label: 'Saturn' },
  { slug: 'rahu', label: 'Rahu' },
  { slug: 'ketu', label: 'Ketu' },
];

export const GALLERY_CATEGORIES = [
  {
    id: 'rashi',
    label: 'Rashi',
    hint: 'Drop multiple thumbnail variants per sign — 1.png, 2.png, 3.png...',
    items: ZODIAC_SIGNS,
  },
  {
    id: 'lagna',
    label: 'Lagna',
    hint: 'Ascendant sign artwork, one folder per sign.',
    items: ZODIAC_SIGNS,
  },
  {
    id: 'planets',
    label: 'Planets',
    hint: 'Navagraha artwork, one folder per planet.',
    items: PLANETS,
  },
  {
    id: 'couples',
    label: 'Couples',
    hint: 'Marriage / compatibility assets.',
    items: [],
  },
];
