import { sequentialFor } from './palette.js';

const DOW = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// cells = [{day, hour, count}]
export default function Heatmap({ cells }) {
  if (cells.length === 0) return <div className="script-empty">No data.</div>;
  const max = Math.max(...cells.map((c) => c.count), 1);
  const byDayHour = new Map(cells.map((c) => [`${c.day}-${c.hour}`, c.count]));

  const cellSize = 22;
  const labelWidth = 80;
  const width = labelWidth + 24 * cellSize;
  const height = DOW.length * cellSize + 20;

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ background: 'var(--surface)', borderRadius: '8px' }}>
      {DOW.map((day, dayIdx) => (
        <g key={day}>
          <text x={labelWidth - 8} y={dayIdx * cellSize + cellSize / 2 + 4} fontSize={9} fill="var(--muted)" textAnchor="end">
            {day.slice(0, 3)}
          </text>
          {Array.from({ length: 24 }, (_, hour) => {
            const count = byDayHour.get(`${day}-${hour}`) || 0;
            return (
              <rect
                key={hour}
                x={labelWidth + hour * cellSize}
                y={dayIdx * cellSize}
                width={cellSize - 2}
                height={cellSize - 2}
                fill={sequentialFor(count, max)}
                rx={2}
              >
                <title>{`${day} ${hour}:00 — ${count.toLocaleString()} comments`}</title>
              </rect>
            );
          })}
        </g>
      ))}
      {[0, 6, 12, 18].map((hour) => (
        <text key={hour} x={labelWidth + hour * cellSize} y={DOW.length * cellSize + 14} fontSize={9} fill="var(--muted)">
          {hour}:00
        </text>
      ))}
    </svg>
  );
}
