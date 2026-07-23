// points = [{x, y, label}]
export default function ScatterChart({ points, xLabel, yLabel, height = 320, color = '#3987e5' }) {
  const width = 700;
  const padding = { top: 10, right: 15, bottom: 34, left: 55 };
  if (points.length === 0) return <div className="script-empty">No data.</div>;

  const maxX = Math.max(...points.map((p) => p.x), 1);
  const maxY = Math.max(...points.map((p) => p.y), 1);
  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;

  const xFor = (x) => padding.left + (x / maxX) * plotW;
  const yFor = (y) => padding.top + plotH - (y / maxY) * plotH;

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ background: 'var(--surface)', borderRadius: '8px' }}>
      <line x1={padding.left} y1={padding.top} x2={padding.left} y2={height - padding.bottom} stroke="var(--line)" />
      <line x1={padding.left} y1={height - padding.bottom} x2={width - padding.right} y2={height - padding.bottom} stroke="var(--line)" />
      <text x={padding.left} y={height - 8} fontSize={10} fill="var(--muted)">{xLabel} →</text>
      <text x={4} y={padding.top + 8} fontSize={10} fill="var(--muted)" transform={`rotate(-90 4 ${padding.top + 8})`}>{yLabel} →</text>
      {points.map((p, i) => (
        <circle key={i} cx={xFor(p.x)} cy={yFor(p.y)} r={4} fill={color} opacity={0.75}>
          <title>{`${p.label}\n${xLabel}: ${p.x.toLocaleString()}\n${yLabel}: ${p.y.toLocaleString()}`}</title>
        </circle>
      ))}
    </svg>
  );
}
