import { useState } from 'react';
import GraphView from '../knowledge-graph/GraphView.jsx';
import ResearchNote from '../../shared/ResearchNote.jsx';
import {
  fetchDashboard,
  fetchDemand,
  fetchEntities,
  fetchGaps,
  fetchGraph,
  fetchQuestions,
  fetchRecommendations,
  fetchTopics,
  fetchVideos,
  fetchViewerProfiles,
} from './horoscopeDemandClient.js';

const SECTIONS = [
  { id: 'dashboard', label: 'Dashboard', load: fetchDashboard },
  { id: 'demand', label: 'Audience Demand', load: fetchDemand },
  { id: 'topics', label: 'Topic Popularity', load: fetchTopics },
  { id: 'gaps', label: 'Content Gap Analysis', load: fetchGaps },
  { id: 'entities', label: 'Structured Requests (Birth Data)', load: fetchEntities },
  { id: 'questions', label: 'Question Clustering', load: fetchQuestions },
  { id: 'videos', label: 'Videos Satisfying Demand', load: fetchVideos },
  { id: 'profiles', label: 'Viewer Profiles', load: fetchViewerProfiles },
  { id: 'graph', label: 'Knowledge Graph', load: () => fetchGraph('topic-network') },
  { id: 'recommendations', label: 'Recommendation Engine', load: fetchRecommendations },
];

function BarRow({ label, value, max, valueLabel }) {
  const pct = max > 0 ? Math.max((value / max) * 100, 2) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.35rem 0' }}>
      <span style={{ flex: '0 0 200px', fontSize: '0.85rem', color: 'var(--mist)' }}>{label}</span>
      <div style={{ flex: 1, background: 'var(--surface)', borderRadius: '4px', overflow: 'hidden', height: '10px' }}>
        <div style={{ width: `${pct}%`, background: 'var(--copper)', height: '100%' }} />
      </div>
      <span style={{ flex: '0 0 140px', textAlign: 'right', fontSize: '0.8rem', color: 'var(--muted)' }}>
        {valueLabel ?? value}
      </span>
    </div>
  );
}

function NotPopulated({ data }) {
  return <div className="script-empty">{data.message}</div>;
}

function DashboardView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-panel">
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        <div className="script-row">
          <span className="script-row__topic">How many viewers request horoscope readings?</span>
          <span className="script-row__status">{data.total_horoscope_requests.toLocaleString()} requests · {data.unique_requesters.toLocaleString()} unique users</span>
        </div>
        <div className="script-row">
          <span className="script-row__topic">Which videos satisfy audience demand?</span>
          <span className="script-row__status">{data.videos_satisfying_demand.toLocaleString()} videos</span>
        </div>
      </div>
      <div className="field-label">
        <span>Most requested topics</span>
      </div>
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        {data.most_requested_topics.map((t) => (
          <div className="script-row" key={t.topic}>
            <span className="script-row__topic">{t.topic}</span>
            <span className="script-row__status">{t.demand} requests</span>
          </div>
        ))}
      </div>
      {data.highest_gap_topic && (
        <div className="alert alert--success">
          Highest gap: <strong>{data.highest_gap_topic.topic}</strong> — {data.highest_gap_topic.demand} asked vs {data.highest_gap_topic.coverage} videos (gap score {data.highest_gap_topic.gap_score})
        </div>
      )}
    </div>
  );
}

function DemandView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-panel">
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        <div className="script-row">
          <span className="script-row__topic">Total comments / horoscope requests</span>
          <span className="script-row__status">{data.total_comments.toLocaleString()} / {data.total_horoscope_requests.toLocaleString()} ({data.request_pct_overall}%)</span>
        </div>
        <div className="script-row">
          <span className="script-row__topic">Videos / channels with requests</span>
          <span className="script-row__status">{data.videos_with_requests} videos · {data.channels_with_requests} channels</span>
        </div>
        <div className="script-row">
          <span className="script-row__topic">Unique requesters</span>
          <span className="script-row__status">{data.unique_requesters.toLocaleString()}</span>
        </div>
        <div className="script-row">
          <span className="script-row__topic">Demand growth (30d vs prior 30d)</span>
          <span className="script-row__status">{data.demand_growth_rate}x</span>
        </div>
      </div>
      <div className="field-label">
        <span>Requests by Channel</span>
      </div>
      <div className="script-list">
        {data.channels.map((row, i) => (
          <div className="script-row" key={i}>
            <span className="script-row__topic">{row.title}</span>
            <span className="script-row__status">{row.requests} requests</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TopicsView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  const rows = [...data.topics].sort((a, b) => b.demand - a.demand);
  const max = Math.max(...rows.map((r) => r.demand), 1);
  return (
    <div className="script-list">
      {rows.map((row) => (
        <BarRow key={row.topic} label={row.topic} value={row.demand} max={max} valueLabel={`${row.demand} (${row.percentage}%) ${row.growth}x`} />
      ))}
    </div>
  );
}

function GapsView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  const max = Math.max(...data.gaps.map((r) => r.mkgi), 1);
  return (
    <div className="script-list">
      {data.gaps.map((row) => (
        <BarRow
          key={row.topic}
          label={row.topic}
          value={row.mkgi}
          max={max}
          valueLabel={`${row.demand} asked / ${row.coverage} made`}
        />
      ))}
    </div>
  );
}

function EntitiesView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  const maxZodiac = Math.max(...data.zodiac_signs.map((r) => r.count), 1);
  return (
    <div className="script-panel">
      <div className="script-list" style={{ marginBottom: '1rem' }}>
        <div className="script-row">
          <span className="script-row__topic">Requests with extracted birth date / time</span>
          <span className="script-row__status">{data.with_birth_date} / {data.with_birth_time} (of {data.total_requests})</span>
        </div>
      </div>
      <div className="field-label">
        <span>Zodiac sign mentions</span>
      </div>
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        {data.zodiac_signs.map((row) => (
          <BarRow key={row.label} label={row.label} value={row.count} max={maxZodiac} valueLabel={row.count} />
        ))}
      </div>
      <div className="field-label">
        <span>Structured request examples</span>
      </div>
      <div className="script-list">
        {data.structured_examples.length === 0 && <div className="script-empty">None extracted yet.</div>}
        {data.structured_examples.map((row, i) => (
          <div className="script-row" key={i}>
            <span className="script-row__topic">{row.normalized_text}</span>
            <span className="script-row__status">
              {[row.zodiac_sign, row.birth_date, row.birth_time, row.nakshatra, row.gender, row.age].filter(Boolean).join(' · ')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function QuestionsView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-list">
      {data.clusters.map((cluster) => (
        <div key={cluster.cluster} className="script-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="script-row__topic" style={{ fontWeight: 600 }}>{cluster.top_terms.join(', ')}</span>
            <span className="script-row__status">{cluster.size} comments</span>
          </div>
          {cluster.example_comments.map((text, i) => (
            <span key={i} style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{text}</span>
          ))}
        </div>
      ))}
    </div>
  );
}

function VideosView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-list">
      {data.videos.map((row, i) => (
        <div className="script-row" key={i}>
          <span className="script-row__topic">{row.title}</span>
          <span className="script-row__status">{row.requests} requests ({row.request_pct}%) · {row.view_count?.toLocaleString()} views</span>
        </div>
      ))}
    </div>
  );
}

function ProfilesView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-panel">
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        <div className="script-row">
          <span className="script-row__topic">Unique users / returning commenters</span>
          <span className="script-row__status">{data.total_unique_users.toLocaleString()} / {data.returning_commenters.toLocaleString()}</span>
        </div>
        <div className="script-row">
          <span className="script-row__topic">Multi-topic interest / cross-channel</span>
          <span className="script-row__status">{data.multi_topic_users} / {data.cross_channel_users}</span>
        </div>
      </div>
      <div className="field-label">
        <span>Most active returning commenters</span>
      </div>
      <div className="script-list">
        {data.top_returning.map((row, i) => (
          <div className="script-row" key={i}>
            <span className="script-row__topic">{row.author_name}</span>
            <span className="script-row__status">
              {row.total_requests} requests · {row.distinct_topics} topics · {row.distinct_channels} channels · mostly {row.top_request_type}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function GraphSection({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return <GraphView nodes={data.nodes} edges={data.edges} />;
}

function RecommendationsView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  if (!data.recommendation) return <div className="script-empty">{data.reason}</div>;
  const r = data.recommendation;
  return (
    <div className="alert alert--success">
      <div style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>{r.suggested_title}</div>
      <div style={{ fontSize: '0.8rem' }}>Topic: {r.suggested_topic}</div>
      <div style={{ fontSize: '0.8rem' }}>Keywords: {r.suggested_keywords.join(', ')}</div>
      <div style={{ fontSize: '0.8rem' }}>
        Best publish time: {r.best_publishing_day ?? '-'} at {r.best_publishing_hour != null ? `${r.best_publishing_hour}:00` : '-'}
      </div>
      <div style={{ fontSize: '0.8rem', marginTop: '0.3rem' }}>{r.reason}</div>
      <div style={{ fontSize: '0.8rem', marginTop: '0.4rem' }}>
        Expected demand: {r.expected_demand} · Expected views: {r.expected_views.toLocaleString()} · Confidence: {r.confidence}
      </div>
    </div>
  );
}

const VIEWS = {
  dashboard: DashboardView,
  demand: DemandView,
  topics: TopicsView,
  gaps: GapsView,
  entities: EntitiesView,
  questions: QuestionsView,
  videos: VideosView,
  profiles: ProfilesView,
  graph: GraphSection,
  recommendations: RecommendationsView,
};

export default function HoroscopeDemandPanel() {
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
        <span>Horoscope Demand Intelligence</span>
        <span className="field-label__count">9,015 horoscope requests across 271K comments · local ML, no external API</span>
      </div>

      <ResearchNote question="How much horoscope-reading demand exists, which topics are underserved, and who's asking?">
        <p>
          Comments classified as horoscope requests (local heuristics/ML, no external API) are
          the base for every section below.
        </p>
        <dl className="research-note__list">
          <dt>Dashboard</dt>
          <dd>Top-line summary: total requests, unique requesters, videos satisfying demand, and the single biggest content gap.</dd>
          <dt>Audience Demand</dt>
          <dd>What share of all comments are horoscope requests, by channel, plus 30-day-over-30-day demand growth.</dd>
          <dt>Topic Popularity</dt>
          <dd>Request share and growth per zodiac/topic — which signs or themes people ask about most.</dd>
          <dt>Content Gap Analysis</dt>
          <dd>Gap score = demand (asked) ÷ coverage (videos made). Highest score = biggest opportunity.</dd>
          <dt>Structured Requests (Birth Data)</dt>
          <dd>How often commenters actually supply birth date/time/nakshatra when requesting a reading — extracted via pattern matching, with example extractions.</dd>
          <dt>Question Clustering</dt>
          <dd>Requests grouped into clusters (TF-IDF + KMeans) by the actual phrasing/topic of the question.</dd>
          <dt>Videos Satisfying Demand</dt>
          <dd>Which videos are already absorbing horoscope-request comments, and at what share.</dd>
          <dt>Viewer Profiles</dt>
          <dd>Unique vs. returning requesters, and how many ask about multiple topics or across multiple channels.</dd>
          <dt>Knowledge Graph</dt>
          <dd>Node-and-edge view of how horoscope topics connect to channels, videos, and viewers.</dd>
          <dt>Recommendation Engine</dt>
          <dd>A single suggested next video — topic, title, best publish time — synthesized from the sections above.</dd>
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
