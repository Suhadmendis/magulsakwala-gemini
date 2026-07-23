import { colorFor } from './palette.js';

// Simple horizontal bar chart: data = [{label, value}]
export function HBarChart({ data, valueFormat }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="script-list">
      {data.map((d, i) => (
        <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.3rem 0' }}>
          <span style={{ flex: '0 0 190px', fontSize: '0.82rem', color: 'var(--mist)' }}>{d.label}</span>
          <div style={{ flex: 1, background: 'var(--surface)', borderRadius: '4px', overflow: 'hidden', height: '12px' }}>
            <div style={{ width: `${Math.max((d.value / max) * 100, 1.5)}%`, background: colorFor(i), height: '100%', borderRadius: '4px' }} />
          </div>
          <span style={{ flex: '0 0 90px', textAlign: 'right', fontSize: '0.78rem', color: 'var(--muted)' }}>
            {valueFormat ? valueFormat(d.value) : d.value.toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
}

// Stacked horizontal bar chart: data = [{label, series: {key: value}}], series = [{key, label, color}]
export function StackedBarChart({ data, series }) {
  const totals = data.map((d) => series.reduce((sum, s) => sum + (d.series[s.key] || 0), 0));
  const max = Math.max(...totals, 1);
  return (
    <div>
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.6rem', fontSize: '0.75rem' }}>
        {series.map((s) => (
          <span key={s.key} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <span style={{ width: 9, height: 9, borderRadius: 2, background: s.color, display: 'inline-block' }} />
            <span style={{ color: 'var(--muted)' }}>{s.label}</span>
          </span>
        ))}
      </div>
      <div className="script-list">
        {data.map((d, i) => (
          <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.3rem 0' }}>
            <span style={{ flex: '0 0 190px', fontSize: '0.82rem', color: 'var(--mist)' }}>{d.label}</span>
            <div style={{ flex: 1, display: 'flex', gap: '2px', height: '12px' }}>
              {series.map((s) => {
                const value = d.series[s.key] || 0;
                const pct = (value / max) * 100;
                if (pct <= 0) return null;
                return (
                  <div key={s.key} style={{ width: `${pct}%`, background: s.color, borderRadius: '2px' }}>
                    <title>{`${s.label}: ${value.toLocaleString()}`}</title>
                  </div>
                );
              })}
            </div>
            <span style={{ flex: '0 0 70px', textAlign: 'right', fontSize: '0.78rem', color: 'var(--muted)' }}>
              {totals[i].toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
