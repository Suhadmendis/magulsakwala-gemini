import { useState } from 'react';
import { createTopics } from './topicsClient.js';

const EXAMPLE = `{
  "topic": "Saturn in the Fourth House",
  "period": "monthly",
  "planet": "Saturn",
  "rashi": "Cancer",
  "house": 4,
  "placement_type": "House",
  "nakshatra": "Pushya",
  "ascendant": "Sagittarius",
  "duration_minutes": 15,
  "target_audience": "General Audience",
  "notes": "Mention both positive and challenging effects",
  "search_keyword": "Saturn in Fourth House Vedic Astrology"
}`;

export default function TopicJsonImporter({ onInserted }) {
  const [text, setText] = useState('');
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleInsert() {
    setError(null);
    setResult(null);

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      setError('Invalid JSON.');
      return;
    }

    const withStatus = (row) => ({ status: 'reviewed', ...row });
    const payload = Array.isArray(data) ? data.map(withStatus) : withStatus(data);

    setSubmitting(true);
    try {
      const response = await createTopics(payload);
      setResult(`Inserted: ${response.inserted.join(', ')}`);
      setText('');
      onInserted?.();
    } catch (err) {
      setError(err.message ?? 'Failed to insert topics');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Add topic (JSON)</span>
      </div>

      <textarea
        className="textarea json-importer__textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste JSON here"
        rows={14}
      />

      <button
        className="script-row__proceed json-importer__submit"
        onClick={handleInsert}
        disabled={submitting || text.trim() === ''}
      >
        {submitting ? 'Inserting...' : 'Insert'}
      </button>

      {error && <div className="alert">{error}</div>}
      {result && <div className="script-empty">{result}</div>}

      <div className="json-importer__guide">
        <div className="field-label">
          <span>JSON guide</span>
        </div>
        <pre className="json-importer__example">{EXAMPLE}</pre>
      </div>
    </div>
  );
}
