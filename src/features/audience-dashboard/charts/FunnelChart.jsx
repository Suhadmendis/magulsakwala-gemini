import { SEQUENTIAL } from './palette.js';

// stages = [{stage, value, estimated}]
export default function FunnelChart({ stages }) {
  const max = Math.max(...stages.map((s) => s.value), 1);
  const steps = [SEQUENTIAL[3], SEQUENTIAL[3], SEQUENTIAL[4], SEQUENTIAL[4], SEQUENTIAL[5], SEQUENTIAL[5], SEQUENTIAL[6]];

  return (
    <div className="script-list">
      {stages.map((s, i) => {
        const pct = Math.max((s.value / max) * 100, 3);
        const conversion = i > 0 && stages[i - 1].value > 0 ? Math.round((s.value / stages[i - 1].value) * 1000) / 10 : null;
        return (
          <div key={s.stage} style={{ padding: '0.3rem 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.2rem' }}>
              <span style={{ color: 'var(--mist)' }}>
                {s.stage}{s.estimated && <span style={{ color: 'var(--copper)', fontSize: '0.68rem' }}> (estimated)</span>}
              </span>
              <span style={{ color: 'var(--muted)' }}>
                {s.value.toLocaleString()}{conversion !== null && ` · ${conversion}% of prior`}
              </span>
            </div>
            <div style={{ background: 'var(--surface)', borderRadius: '4px', height: '16px', overflow: 'hidden' }}>
              <div style={{ width: `${pct}%`, background: steps[i % steps.length], height: '100%', opacity: s.estimated ? 0.6 : 1 }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
