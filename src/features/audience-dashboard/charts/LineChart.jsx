import { colorFor } from './palette.js';

// series = [{label, points: [{period, value}]}]
export default function LineChart({ series, height = 220 }) {
  const width = 700;
  const padding = { top: 10, right: 10, bottom: 24, left: 40 };
  const allPoints = series.flatMap((s) => s.points);
  if (allPoints.length === 0) return <div className="script-empty">No data.</div>;

  const periods = [...new Set(allPoints.map((p) => p.period))].sort();
  const maxValue = Math.max(...allPoints.map((p) => p.value), 1);
  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;

  const xFor = (period) => {
    const idx = periods.indexOf(period);
    return padding.left + (periods.length > 1 ? (idx / (periods.length - 1)) * plotW : plotW / 2);
  };
  const yFor = (value) => padding.top + plotH - (value / maxValue) * plotH;

  return (
    <div>
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.5rem', fontSize: '0.75rem', flexWrap: 'wrap' }}>
        {series.map((s, i) => (
          <span key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <span style={{ width: 14, height: 2, background: colorFor(i), display: 'inline-block' }} />
            <span style={{ color: 'var(--muted)' }}>{s.label}</span>
          </span>
        ))}
      </div>
      <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ background: 'var(--surface)', borderRadius: '8px' }}>
        <line x1={padding.left} y1={padding.top} x2={padding.left} y2={height - padding.bottom} stroke="var(--line)" />
        <line x1={padding.left} y1={height - padding.bottom} x2={width - padding.right} y2={height - padding.bottom} stroke="var(--line)" />
        <text x={padding.left - 6} y={padding.top + 4} fontSize={9} fill="var(--muted)" textAnchor="end">{maxValue}</text>
        <text x={padding.left - 6} y={height - padding.bottom} fontSize={9} fill="var(--muted)" textAnchor="end">0</text>
        {periods.map((p, i) => (
          i % Math.ceil(periods.length / 8 || 1) === 0 && (
            <text key={p} x={xFor(p)} y={height - 6} fontSize={8} fill="var(--muted)" textAnchor="middle">{p.slice(2, 7)}</text>
          )
        ))}
        {series.map((s, i) => {
          const points = periods
            .map((p) => s.points.find((pt) => pt.period === p))
            .filter(Boolean);
          if (points.length === 0) return null;
          const path = points.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(pt.period)} ${yFor(pt.value)}`).join(' ');
          return (
            <g key={s.label}>
              <path d={path} fill="none" stroke={colorFor(i)} strokeWidth={2} />
              {points.map((pt) => (
                <circle key={pt.period} cx={xFor(pt.period)} cy={yFor(pt.value)} r={2.5} fill={colorFor(i)}>
                  <title>{`${s.label} · ${pt.period}: ${pt.value.toLocaleString()}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
