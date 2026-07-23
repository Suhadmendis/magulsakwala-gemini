import { colorFor } from './palette.js';

// data: [{label, value}]
export default function PieChart({ data, size = 200 }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (total === 0) return <div className="script-empty">No data.</div>;

  const radius = size / 2;
  const inner = radius * 0.55;
  let angle = -Math.PI / 2;

  const arcs = data.map((d, i) => {
    const fraction = d.value / total;
    const start = angle;
    const end = angle + fraction * Math.PI * 2;
    angle = end;
    const x1 = radius + radius * Math.cos(start);
    const y1 = radius + radius * Math.sin(start);
    const x2 = radius + radius * Math.cos(end);
    const y2 = radius + radius * Math.sin(end);
    const ix1 = radius + inner * Math.cos(start);
    const iy1 = radius + inner * Math.sin(start);
    const ix2 = radius + inner * Math.cos(end);
    const iy2 = radius + inner * Math.sin(end);
    const largeArc = fraction > 0.5 ? 1 : 0;
    const path = [
      `M ${ix1} ${iy1}`,
      `L ${x1} ${y1}`,
      `A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`,
      `L ${ix2} ${iy2}`,
      `A ${inner} ${inner} 0 ${largeArc} 0 ${ix1} ${iy1}`,
      'Z',
    ].join(' ');
    return { path, color: colorFor(i), label: d.label, value: d.value, pct: Math.round(fraction * 1000) / 10 };
  });

  return (
    <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {arcs.map((a, i) => (
          <path key={i} d={a.path} fill={a.color} stroke="var(--ink)" strokeWidth={2}>
            <title>{`${a.label}: ${a.value.toLocaleString()} (${a.pct}%)`}</title>
          </path>
        ))}
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
        {arcs.map((a, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: a.color, display: 'inline-block', flexShrink: 0 }} />
            <span style={{ color: 'var(--mist)' }}>{a.label}</span>
            <span style={{ color: 'var(--muted)' }}>{a.value.toLocaleString()} ({a.pct}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
}
