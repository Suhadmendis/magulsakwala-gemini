import { useState } from 'react';
import { fetchChannels, fetchOverview, fetchTopics, fetchTrends } from './demographicsClient.js';
import ResearchNote from '../../shared/ResearchNote.jsx';

const SECTIONS = [
  { id: 'overview', label: 'Overview', load: fetchOverview },
  { id: 'topics', label: 'Marriage & Topic Breakdown', load: fetchTopics },
  { id: 'channels', label: 'Channel Analytics', load: fetchChannels },
  { id: 'trends', label: 'Time Trends', load: fetchTrends },
];

function BarRow({ label, value, max, valueLabel, color }) {
  const pct = max > 0 ? Math.max((value / max) * 100, 2) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.35rem 0' }}>
      <span style={{ flex: '0 0 170px', fontSize: '0.85rem', color: 'var(--mist)' }}>{label}</span>
      <div style={{ flex: 1, background: 'var(--surface)', borderRadius: '4px', overflow: 'hidden', height: '10px' }}>
        <div style={{ width: `${pct}%`, background: color || 'var(--copper)', height: '100%' }} />
      </div>
      <span style={{ flex: '0 0 120px', textAlign: 'right', fontSize: '0.8rem', color: 'var(--muted)' }}>
        {valueLabel ?? value}
      </span>
    </div>
  );
}

function NotPopulated({ data }) {
  return <div className="script-empty">{data.message}</div>;
}

function Disclaimer({ text }) {
  return (
    <div className="alert" style={{ marginBottom: '1rem', fontSize: '0.78rem' }}>
      {text}
    </div>
  );
}

function OverviewView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  const max = Math.max(data.male_count, data.female_count, data.unknown_count, 1);
  return (
    <div className="script-panel">
      <Disclaimer text={data.disclaimer} />
      <div className="script-list">
        <BarRow label="Predicted Male" value={data.male_count} max={max} valueLabel={`${data.male_count.toLocaleString()} (${data.male_pct}%)`} color="#5b8ee8" />
        <BarRow label="Predicted Female" value={data.female_count} max={max} valueLabel={`${data.female_count.toLocaleString()} (${data.female_pct}%)`} color="#e85b9e" />
        <BarRow label="Unknown" value={data.unknown_count} max={max} valueLabel={`${data.unknown_count.toLocaleString()} (${data.unknown_pct}%)`} color="var(--muted)" />
      </div>
      <div className="script-row" style={{ marginTop: '0.75rem' }}>
        <span className="script-row__topic">Total commenters analyzed</span>
        <span className="script-row__status">{data.total_commenters.toLocaleString()}</span>
      </div>
      <div className="script-row">
        <span className="script-row__topic">Avg confidence (Male/Female predictions only)</span>
        <span className="script-row__status">{data.avg_confidence_known}</span>
      </div>
    </div>
  );
}

function TopicGenderTable({ title, rows }) {
  return (
    <>
      <div className="field-label">
        <span>{title}</span>
      </div>
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        {rows.length === 0 && <div className="script-empty">No data yet.</div>}
        {rows.map((row) => (
          <div className="script-row" key={row.topic}>
            <span className="script-row__topic">{row.topic}</span>
            <span className="script-row__status">
              M {row.male} · F {row.female} · Unknown {row.unknown}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

function TopicsView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-panel">
      <TopicGenderTable title="Marriage inquiries by predicted gender" rows={data.marriage_topics} />
      <TopicGenderTable title="Horoscope requests by predicted gender" rows={data.horoscope_topics} />
    </div>
  );
}

function ChannelsView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-list">
      {data.channels.map((row, i) => (
        <div className="script-row" key={i}>
          <span className="script-row__topic">{row.title}</span>
          <span className="script-row__status">
            M {row.male.toLocaleString()} · F {row.female.toLocaleString()} · marriage M{row.marriage_requests_male}/F{row.marriage_requests_female} · career M{row.career_requests_male}/F{row.career_requests_female} · health M{row.health_requests_male}/F{row.health_requests_female}
          </span>
        </div>
      ))}
    </div>
  );
}

function TrendsView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  const max = Math.max(...data.monthly.map((r) => r.male + r.female + r.unknown), 1);
  return (
    <div className="script-list">
      {data.monthly.map((row) => (
        <div className="script-row" key={row.period} style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.2rem' }}>
          <span className="script-row__topic">{row.period}</span>
          <BarRow label="Male" value={row.male} max={max} valueLabel={row.male} color="#5b8ee8" />
          <BarRow label="Female" value={row.female} max={max} valueLabel={row.female} color="#e85b9e" />
        </div>
      ))}
    </div>
  );
}

const VIEWS = {
  overview: OverviewView,
  topics: TopicsView,
  channels: ChannelsView,
  trends: TrendsView,
};

export default function DemographicsPanel() {
  const [selectedId, setSelectedId] = useState(null);
  const [cache, setCache] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSelect = async (section) => {
    setSelectedId(section.id);
    setError(null);
    if (cache[section.id]) return;
    setLoading(true);
    try {
      const result = await section.load();
      setCache((prev) => ({ ...prev, [section.id]: result }));
    } catch (err) {
      setError(err.message ?? 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  const ViewComponent = selectedId ? VIEWS[selectedId] : null;
  const data = selectedId ? cache[selectedId] : null;

  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Commenter Demographics</span>
        <span className="field-label__count">predicted gender from name + text signals · local heuristics, no external API</span>
      </div>

      <ResearchNote question="Who — by predicted gender — is asking what, on which channels, and has that shifted over time?">
        <p>
          Gender is predicted from commenter name + text signals (local heuristics, no external
          API) — it's a statistical guess, not a fact about any individual commenter. Treat
          percentages as directional, not precise.
        </p>
        <dl className="research-note__list">
          <dt>Overview</dt>
          <dd>Male/female/unknown split across all analyzed commenters, plus the classifier's average confidence on non-unknown predictions.</dd>
          <dt>Marriage & Topic Breakdown</dt>
          <dd>Marriage and horoscope request counts split by predicted gender, per topic.</dd>
          <dt>Channel Analytics</dt>
          <dd>Per-channel gender split, plus marriage/career/health request counts broken down by gender.</dd>
          <dt>Time Trends</dt>
          <dd>Monthly male vs. female comment volume — is the audience gender mix shifting.</dd>
        </dl>
      </ResearchNote>

      <div className="script-list" style={{ marginBottom: '1rem' }}>
        {SECTIONS.map((section) => (
          <button
            type="button"
            key={section.id}
            className={`script-row script-row--clickable${section.id === selectedId ? ' script-row--selected' : ''}`}
            onClick={() => handleSelect(section)}
          >
            <span className="script-row__topic">{section.label}</span>
          </button>
        ))}
      </div>

      {error && <div className="alert">{error}</div>}
      {selectedId && loading && <div className="script-empty">Loading...</div>}
      {selectedId && !loading && data && ViewComponent && <ViewComponent data={data} />}
      {!selectedId && <div className="script-empty">Select a research area.</div>}
    </div>
  );
}
