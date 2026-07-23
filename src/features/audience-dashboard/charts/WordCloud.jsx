import { colorFor } from './palette.js';

// words = [{word, count}]
export default function WordCloud({ words }) {
  if (words.length === 0) return <div className="script-empty">No data.</div>;
  const max = Math.max(...words.map((w) => w.count), 1);
  const min = Math.min(...words.map((w) => w.count), 1);

  const sizeFor = (count) => {
    if (max === min) return 16;
    return 12 + ((count - min) / (max - min)) * 28;
  };

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem 1rem', alignItems: 'baseline', padding: '0.5rem' }}>
      {words.map((w, i) => (
        <span
          key={w.word}
          style={{ fontSize: `${sizeFor(w.count)}px`, color: colorFor(i), fontFamily: 'var(--font-display)' }}
          title={`${w.word}: ${w.count}`}
        >
          {w.word}
        </span>
      ))}
    </div>
  );
}
