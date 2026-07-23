import { useEffect, useState } from 'react';
import { fetchCommentIntelligence } from './commentIntelligenceClient.js';
import ResearchNote from '../../shared/ResearchNote.jsx';

const SECTIONS = [
  { id: 'sentiment', label: 'Sentiment Analysis' },
  { id: 'emotion', label: 'Emotion Classification' },
  { id: 'intent', label: 'Intent Classification' },
  { id: 'toxicity', label: 'Toxicity & Profanity' },
  { id: 'language', label: 'Language & Spam Signals' },
];

function BarRow({ label, value, max, valueLabel }) {
  const pct = max > 0 ? Math.max((value / max) * 100, 2) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.35rem 0' }}>
      <span style={{ flex: '0 0 160px', fontSize: '0.85rem', color: 'var(--mist)', textTransform: 'capitalize' }}>{label}</span>
      <div style={{ flex: 1, background: 'var(--surface)', borderRadius: '4px', overflow: 'hidden', height: '10px' }}>
        <div style={{ width: `${pct}%`, background: 'var(--copper)', height: '100%' }} />
      </div>
      <span style={{ flex: '0 0 70px', textAlign: 'right', fontSize: '0.8rem', color: 'var(--muted)' }}>
        {valueLabel ?? value}
      </span>
    </div>
  );
}

function DistributionSection({ title, rows }) {
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>{title}</span>
      </div>
      <div className="script-list">
        {rows.map((row) => (
          <BarRow key={row.label} label={row.label} value={row.count} max={max} valueLabel={row.count} />
        ))}
      </div>
    </div>
  );
}

function ToxicitySection({ data }) {
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Toxicity & Profanity Flags</span>
        <span className="field-label__count">
          {data.toxicity_flagged} toxic · {data.profanity_flagged} profane (of {data.sample_size} sampled)
        </span>
      </div>
      <div className="script-list">
        {data.toxic_examples.length === 0 && <div className="script-empty">No flagged comments in this sample.</div>}
        {data.toxic_examples.map((row, i) => (
          <div className="script-row" key={i}>
            <span className="script-row__topic">{row.normalized_text}</span>
            <span className="script-row__status">tox {row.toxicity_score} · prof {row.profanity_score}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LanguageSection({ data, languageRows }) {
  const max = Math.max(...languageRows.map((r) => r.count), 1);
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Language Mix</span>
      </div>
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        {languageRows.map((row) => (
          <BarRow key={row.label} label={row.label} value={row.count} max={max} valueLabel={row.count} />
        ))}
      </div>
      <div className="field-label">
        <span>Spam Signals</span>
        <span className="field-label__count">{data.spam_flagged} flagged (of {data.sample_size} sampled)</span>
      </div>
      <div className="script-list">
        {data.spam_examples.length === 0 && <div className="script-empty">No spam-flagged comments in this sample.</div>}
        {data.spam_examples.map((row, i) => (
          <div className="script-row" key={i}>
            <span className="script-row__topic">{row.normalized_text}</span>
            <span className="script-row__status">spam {row.spam_score}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CommentIntelligencePanel() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    fetchCommentIntelligence()
      .then(setData)
      .catch((err) => setError(err.message ?? 'Failed to load comment intelligence'));
  }, []);

  if (error) return <div className="alert">{error}</div>;
  if (!data) return <div className="script-empty">Loading...</div>;
  if (!data.populated) return <div className="script-empty">{data.message}</div>;

  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Comment Intelligence</span>
        <span className="field-label__count">{data.sample_size} comments analyzed (local heuristics, no external API)</span>
      </div>

      <ResearchNote question="What's the emotional tone, intent, and safety profile of the comment sample?">
        <p>
          Local lexicon/heuristic classifiers run over a sample of comments (no external NLP API).
          Percentages are share of the sampled comments, not the full comment table.
        </p>
        <dl className="research-note__list">
          <dt>Sentiment Analysis</dt>
          <dd>Positive / neutral / negative split, keyword-lexicon based.</dd>
          <dt>Emotion Classification</dt>
          <dd>Dominant emotion per comment (e.g. joy, anger, worry), keyword-lexicon based.</dd>
          <dt>Intent Classification</dt>
          <dd>What the commenter is trying to do — ask a question, request a topic, praise, complain, etc.</dd>
          <dt>Toxicity & Profanity</dt>
          <dd>Flag counts plus example flagged comments, each with a 0–1 toxicity and profanity score.</dd>
          <dt>Language & Spam Signals</dt>
          <dd>Detected language mix (not verified viewer location) and comments flagged as likely spam.</dd>
        </dl>
      </ResearchNote>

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

      {!selectedId && <div className="script-empty">Select a section to view results.</div>}
      {selectedId === 'sentiment' && <DistributionSection title="Sentiment Distribution" rows={data.sentiment} />}
      {selectedId === 'emotion' && <DistributionSection title="Emotion Distribution" rows={data.emotion} />}
      {selectedId === 'intent' && <DistributionSection title="Intent Distribution" rows={data.intent} />}
      {selectedId === 'toxicity' && <ToxicitySection data={data} />}
      {selectedId === 'language' && <LanguageSection data={data} languageRows={data.language} />}
    </div>
  );
}
