const PATHS = {
  aries: ['M30,80 C10,60 15,20 42,32', 'M70,80 C90,60 85,20 58,32'],
  taurus: ['M22,48 C22,20 42,20 42,42', 'M78,48 C78,20 58,20 58,42', 'M50,68 a20,18 0 1,0 0.1,0'],
  gemini: ['M18,18 L82,18', 'M18,82 L82,82', 'M32,18 L32,82', 'M68,18 L68,82'],
  cancer: ['M34,30 a9,9 0 1,0 0.1,0', 'M34,38 C34,60 66,42 66,64', 'M66,72 a9,9 0 1,0 -0.1,0'],
  leo: ['M62,20 C38,20 28,38 32,54 C36,70 56,72 62,58 C66,48 54,42 48,50', 'M62,58 C68,58 80,62 76,74 a8,8 0 1,1 -14,-4'],
  virgo: [
    'M16,18 L16,64 C16,76 30,76 30,64 L30,18',
    'M30,44 C30,64 44,64 44,44 L44,18',
    'M44,48 C44,70 58,76 58,60 C58,50 48,52 50,60 C52,70 66,74 78,58',
  ],
  libra: ['M20,30 L80,30', 'M28,56 C40,42 60,42 72,56', 'M16,78 L84,78'],
  scorpio: [
    'M16,18 L16,64 C16,76 30,76 30,64 L30,18',
    'M30,44 C30,64 44,64 44,44 L44,18',
    'M44,52 L70,78',
    'M56,78 L70,78 L70,64',
  ],
  sagittarius: ['M18,82 L82,18', 'M60,18 L82,18 L82,40', 'M38,50 L54,66'],
  capricorn: [
    'M18,20 L36,62 L54,20',
    'M54,40 C54,60 70,52 70,66 C70,80 54,80 54,68 C54,60 64,60 64,68',
  ],
  aquarius: ['M14,36 L30,24 L46,44 L62,24 L78,44 L92,24', 'M14,66 L30,54 L46,74 L62,54 L78,74 L92,54'],
  pisces: ['M36,14 C14,36 14,64 36,86', 'M64,14 C86,36 86,64 64,86', 'M14,50 L86,50'],
};

export default function ZodiacIcon({ sign, size = 64, color = 'currentColor', strokeWidth = 7 }) {
  const paths = PATHS[(sign || '').toLowerCase()];
  if (!paths) return null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
