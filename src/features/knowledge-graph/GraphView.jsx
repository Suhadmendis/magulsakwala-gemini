import { useMemo } from 'react';

const TYPE_COLOR = {
  Channel: '#e8895a',
  Video: '#5b6474',
  Topic: '#f2b134',
  User: '#3d4654',
  Recommendation: '#e46464',
};

const TYPE_RADIUS = {
  Channel: 7,
  Video: 3.5,
  Topic: 10,
  User: 3,
  Recommendation: 12,
};

function simulateLayout(nodes, edges, width, height, iterations = 220) {
  const positions = new Map();
  nodes.forEach((n, i) => {
    const angle = (i / Math.max(nodes.length, 1)) * Math.PI * 2;
    const r = Math.min(width, height) * 0.35;
    positions.set(n.id, {
      x: width / 2 + Math.cos(angle) * r + (Math.random() - 0.5) * 20,
      y: height / 2 + Math.sin(angle) * r + (Math.random() - 0.5) * 20,
      vx: 0,
      vy: 0,
    });
  });

  const repulsion = 800;
  const springLength = 60;
  const springStrength = 0.02;
  const centerStrength = 0.01;
  const damping = 0.85;

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < nodes.length; i++) {
      const a = positions.get(nodes[i].id);
      for (let j = i + 1; j < nodes.length; j++) {
        const b = positions.get(nodes[j].id);
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distSq = dx * dx + dy * dy || 0.01;
        const dist = Math.sqrt(distSq);
        const force = repulsion / distSq;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        a.vx += fx;
        a.vy += fy;
        b.vx -= fx;
        b.vy -= fy;
      }
    }
    edges.forEach((e) => {
      const a = positions.get(e.source);
      const b = positions.get(e.target);
      if (!a || !b) return;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const force = (dist - springLength) * springStrength;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    });
    positions.forEach((p) => {
      p.vx += (width / 2 - p.x) * centerStrength;
      p.vy += (height / 2 - p.y) * centerStrength;
      p.vx *= damping;
      p.vy *= damping;
      p.x += p.vx;
      p.y += p.vy;
      p.x = Math.max(20, Math.min(width - 20, p.x));
      p.y = Math.max(20, Math.min(height - 20, p.y));
    });
  }

  return positions;
}

export default function GraphView({ nodes, edges, height = 520 }) {
  const width = 900;
  const positions = useMemo(() => simulateLayout(nodes, edges, width, height), [nodes, edges, height]);

  if (nodes.length === 0) {
    return <div className="script-empty">No nodes to display.</div>;
  }

  return (
    <div>
      <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ background: 'var(--surface)', borderRadius: '8px' }}>
        {edges.map((e, i) => {
          const a = positions.get(e.source);
          const b = positions.get(e.target);
          if (!a || !b) return null;
          return (
            <line
              key={i}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="var(--line)"
              strokeWidth={Math.min(1 + Math.log1p(e.weight || 1) * 0.4, 3)}
              opacity={0.5}
            />
          );
        })}
        {nodes.map((n) => {
          const p = positions.get(n.id);
          if (!p) return null;
          const color = TYPE_COLOR[n.type] || 'var(--muted)';
          const r = TYPE_RADIUS[n.type] || 4;
          return (
            <g key={n.id}>
              <circle cx={p.x} cy={p.y} r={r} fill={color} stroke="var(--ink)" strokeWidth={1}>
                <title>{`${n.type}: ${n.label}`}</title>
              </circle>
              {(n.type === 'Topic' || n.type === 'Recommendation') && (
                <text x={p.x + r + 3} y={p.y + 3} fontSize={10} fill="var(--mist)">{n.label}</text>
              )}
            </g>
          );
        })}
      </svg>
      <div style={{ display: 'flex', gap: '1rem', marginTop: '0.6rem', flexWrap: 'wrap', fontSize: '0.72rem', color: 'var(--muted)' }}>
        {Object.entries(TYPE_COLOR).map(([type, color]) => (
          <span key={type} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block' }} />
            {type}
          </span>
        ))}
        <span>{nodes.length} nodes · {edges.length} edges</span>
      </div>
    </div>
  );
}
