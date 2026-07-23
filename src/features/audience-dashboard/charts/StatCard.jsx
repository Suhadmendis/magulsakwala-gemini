export default function StatCard({ label, value, sublabel }) {
  return (
    <div
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--line)',
        borderRadius: '10px',
        padding: '0.9rem 1rem',
        minWidth: '160px',
        flex: '1 1 160px',
      }}
    >
      <div style={{ fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
        {label}
      </div>
      <div style={{ fontSize: '1.5rem', color: 'var(--mist)', fontFamily: 'var(--font-display)', marginTop: '0.25rem' }}>
        {value}
      </div>
      {sublabel && <div style={{ fontSize: '0.72rem', color: 'var(--copper)', marginTop: '0.15rem' }}>{sublabel}</div>}
    </div>
  );
}
