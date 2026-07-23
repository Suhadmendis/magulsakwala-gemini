import { useState } from 'react';
import MarriageAnalysisPanel from '../marriage-analysis/MarriageAnalysisPanel.jsx';

const SECTIONS = [
  { id: 'marriage', label: 'Marriage Analysis' },
];

export default function IntentAnalysisPanel() {
  const [selectedId, setSelectedId] = useState(null);

  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Intent Analysis</span>
        <span className="field-label__count">per-intent deep dives, by video + comment data</span>
      </div>
      <div className="script-list" style={{ marginBottom: '1rem' }}>
        {SECTIONS.map((section) => (
          <button
            type="button"
            key={section.id}
            className={`script-row script-row--clickable${section.id === selectedId ? ' script-row--selected' : ''}`}
            onClick={() => setSelectedId(section.id)}
          >
            <span className="script-row__topic">{section.label}</span>
          </button>
        ))}
      </div>

      {!selectedId && <div className="script-empty">Select an intent to analyze.</div>}
      {selectedId === 'marriage' && <MarriageAnalysisPanel />}
    </div>
  );
}
