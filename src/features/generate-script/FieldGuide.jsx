const FIELD_INFO = [
  { field: 'reference', type: 'Auto-generated', example: 'do not include — server assigns TOPIC-####' },
  { field: 'topic', type: 'Text, required', example: 'Saturn in the Fourth House' },
  { field: 'planet', type: 'Text, optional', example: 'Saturn' },
  { field: 'rashi', type: 'Text, optional', example: 'Cancer' },
  { field: 'house', type: 'Number, optional', example: '4' },
  { field: 'placement_type', type: 'Select, optional', example: 'House / Rashi / Nakshatra / Yoga / Transit / Ascendant' },
  { field: 'nakshatra', type: 'Text, optional', example: 'Pushya' },
  { field: 'ascendant', type: 'Text, optional', example: 'Sagittarius' },
  { field: 'duration_minutes', type: 'Number, required', example: '15' },
  { field: 'target_audience', type: 'Text, optional', example: 'General Audience' },
  { field: 'notes', type: 'Long Text, optional', example: 'Mention both positive and challenging effects' },
  { field: 'search_keyword', type: 'Text, optional', example: 'Saturn in Fourth House Vedic Astrology' },
];

export default function FieldGuide() {
  return (
    <div className="script-panel status-legend">
      <div className="field-label">
        <span>Field guide</span>
      </div>
      <div className="script-list">
        {FIELD_INFO.map(({ field, type, example }) => (
          <div key={field} className="script-row">
            <span className="script-row__status">{field}</span>
            <span className="script-row__status">{type}</span>
            <span className="script-row__topic">{example}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
