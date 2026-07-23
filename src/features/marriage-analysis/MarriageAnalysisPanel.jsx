import { useState } from 'react';
import {
  fetchCompetitors,
  fetchDemand,
  fetchGaps,
  fetchIntentDetection,
  fetchMarriageAnalysis,
  fetchMkgi,
  fetchQuestions,
  fetchRecommendations,
  fetchTopics,
  fetchTrends,
  fetchVideos,
} from './marriageAnalysisClient.js';
import ResearchNote from '../../shared/ResearchNote.jsx';

const SECTIONS = [
  { id: 'overview', label: 'Overview', load: fetchMarriageAnalysis },
  { id: 'intent', label: 'Marriage Intent Detection', load: fetchIntentDetection },
  { id: 'topics', label: 'Marriage Topics', load: fetchTopics },
  { id: 'demand', label: 'Marriage Demand', load: fetchDemand },
  { id: 'videos', label: 'Marriage Videos', load: fetchVideos },
  { id: 'gaps', label: 'Gap Analysis', load: fetchGaps },
  { id: 'mkgi', label: 'Marriage Knowledge Gap Index', load: fetchMkgi },
  { id: 'trends', label: 'Trend Analysis', load: fetchTrends },
  { id: 'competitors', label: 'Competitor Analysis', load: fetchCompetitors },
  { id: 'questions', label: 'Audience Question Clustering', load: fetchQuestions },
  { id: 'recommendations', label: 'Recommendation Engine', load: fetchRecommendations },
];

function BarRow({ label, value, max, valueLabel }) {
  const pct = max > 0 ? Math.max((value / max) * 100, 2) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.35rem 0' }}>
      <span style={{ flex: '0 0 180px', fontSize: '0.85rem', color: 'var(--mist)' }}>{label}</span>
      <div style={{ flex: 1, background: 'var(--surface)', borderRadius: '4px', overflow: 'hidden', height: '10px' }}>
        <div style={{ width: `${pct}%`, background: 'var(--copper)', height: '100%' }} />
      </div>
      <span style={{ flex: '0 0 130px', textAlign: 'right', fontSize: '0.8rem', color: 'var(--muted)' }}>
        {valueLabel ?? value}
      </span>
    </div>
  );
}

function NotPopulated({ data }) {
  return <div className="script-empty">{data.message}</div>;
}

function OverviewView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  const viewsDelta = data.overall_avg_views > 0
    ? Math.round(((data.marriage_avg_views - data.overall_avg_views) / data.overall_avg_views) * 100)
    : 0;
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Marriage-related videos</span>
        <span className="field-label__count">{data.marriage_video_count} videos found</span>
      </div>
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        <div className="script-row">
          <span className="script-row__topic">Avg views (marriage videos vs overall)</span>
          <span className="script-row__status">
            {Math.round(data.marriage_avg_views).toLocaleString()} vs {Math.round(data.overall_avg_views).toLocaleString()} ({viewsDelta >= 0 ? '+' : ''}{viewsDelta}%)
          </span>
        </div>
        {data.top_marriage_videos.map((row, i) => (
          <div className="script-row" key={i}>
            <span className="script-row__topic">{row.title}</span>
            <span className="script-row__status">{row.view_count?.toLocaleString()} views</span>
          </div>
        ))}
      </div>
      <div className="field-label">
        <span>Marriage-intent comments (sample)</span>
        <span className="field-label__count">{data.marriage_comment_count} of {data.comment_analysis_sample_size} sampled</span>
      </div>
      <div className="script-list">
        {data.example_comments.length === 0 && <div className="script-empty">None in this sample.</div>}
        {data.example_comments.map((row, i) => (
          <div className="script-row" key={i}>
            <span className="script-row__topic">{row.normalized_text}</span>
            <span className="script-row__status">{row.sentiment}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function IntentView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  const max = Math.max(...data.intents.map((r) => r.count), 1);
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Marriage Intent Detection</span>
        <span className="field-label__count">
          {data.total_marriage_comments} comments · TF-IDF + Logistic Regression classifier
        </span>
      </div>
      <div className="script-list">
        {data.intents.map((row) => (
          <BarRow key={row.label} label={row.label} value={row.count} max={max} valueLabel={`${row.count} (${row.avg_confidence} conf)`} />
        ))}
      </div>
    </div>
  );
}

function TopicsView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  const max = Math.max(...data.topics.map((r) => r.count), 1);
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Marriage Topics</span>
        <span className="field-label__count">multi-label classifier · count, % of marriage comments, 30d growth</span>
      </div>
      <div className="script-list">
        {data.topics.map((row) => (
          <BarRow
            key={row.label}
            label={row.label}
            value={row.count}
            max={max}
            valueLabel={`${row.count} (${row.percentage}%) ${row.growth}x`}
          />
        ))}
      </div>
    </div>
  );
}

function DemandView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-panel">
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        <div className="script-row">
          <span className="script-row__topic">Total comments / marriage comments</span>
          <span className="script-row__status">
            {data.total_comments.toLocaleString()} / {data.total_marriage_comments.toLocaleString()} ({data.marriage_pct_overall}%)
          </span>
        </div>
        <div className="script-row">
          <span className="script-row__topic">Videos / channels with marriage discussion</span>
          <span className="script-row__status">{data.videos_with_marriage_discussion} videos · {data.channels_with_marriage_discussion} channels</span>
        </div>
        <div className="script-row">
          <span className="script-row__topic">Unique commenters asking about marriage</span>
          <span className="script-row__status">{data.unique_commenters.toLocaleString()}</span>
        </div>
      </div>
      <div className="field-label">
        <span>Demand by Channel</span>
      </div>
      <div className="script-list">
        {data.channels.map((row, i) => (
          <div className="script-row" key={i}>
            <span className="script-row__topic">{row.title}</span>
            <span className="script-row__status">
              {row.marriage_comments}/{row.total_comments} ({row.marriage_pct}%) · {row.unique_users} users
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function VideosView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Videos Generating Most Marriage Discussion</span>
      </div>
      <div className="script-list">
        {data.videos.map((row, i) => (
          <div className="script-row" key={i}>
            <span className="script-row__topic">{row.title}</span>
            <span className="script-row__status">
              {row.marriage_comments} comments ({row.marriage_pct}%) · density {row.marriage_density}/1k · {row.comment_likes} likes · {row.view_count?.toLocaleString()} views
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function GapsView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  const max = Math.max(...data.gaps.map((r) => r.gap_score), 1);
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Gap Analysis</span>
        <span className="field-label__count">demand ÷ supply, highest opportunity first</span>
      </div>
      <div className="script-list">
        {data.gaps.map((row) => (
          <BarRow key={row.topic} label={row.topic} value={row.gap_score} max={max} valueLabel={`${row.demand} asked / ${row.coverage} made`} />
        ))}
      </div>
    </div>
  );
}

function MkgiView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  const max = Math.max(...data.ranking.map((r) => r.mkgi), 1);
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Marriage Knowledge Gap Index</span>
        <span className="field-label__count">(demand × growth × engagement) ÷ existing videos</span>
      </div>
      <div className="script-list">
        {data.ranking.map((row) => (
          <BarRow
            key={row.topic}
            label={row.topic}
            value={row.mkgi}
            max={max}
            valueLabel={`${row.mkgi} (d${row.demand}/g${row.growth}x/e${row.engagement})`}
          />
        ))}
      </div>
    </div>
  );
}

function TrendView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  const max = Math.max(...data.monthly.map((r) => r.count), 1);
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Monthly Marriage Comment Volume</span>
        <span className="field-label__count">{data.weekly.length} weeks · {data.quarterly.length} quarters tracked</span>
      </div>
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        {data.monthly.map((row) => (
          <BarRow key={row.period} label={row.period} value={row.count} max={max} valueLabel={row.count} />
        ))}
      </div>
      <div className="field-label">
        <span>Emerging topics</span>
      </div>
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        {data.emerging_topics.length === 0 && <div className="script-empty">None crossing the growth threshold yet.</div>}
        {data.emerging_topics.map((row) => (
          <div className="script-row" key={row.topic}>
            <span className="script-row__topic">{row.topic}</span>
            <span className="script-row__status">{row.growth}x recent growth</span>
          </div>
        ))}
      </div>
      <div className="field-label">
        <span>Declining topics</span>
      </div>
      <div className="script-list">
        {data.declining_topics.length === 0 && <div className="script-empty">None declining significantly.</div>}
        {data.declining_topics.map((row) => (
          <div className="script-row" key={row.topic}>
            <span className="script-row__topic">{row.topic}</span>
            <span className="script-row__status">{row.growth}x recent growth</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CompetitorsView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Competitor Comparison</span>
        <span className="field-label__count">ranked by marriage discussion %</span>
      </div>
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        {data.channels.map((row, i) => (
          <div className="script-row" key={i}>
            <span className="script-row__topic">{row.title}</span>
            <span className="script-row__status">
              {row.marriage_pct}% · {row.marriage_comments} comments · {row.upload_frequency} vids/mo · {Math.round(row.avg_views).toLocaleString()} avg views · specializes in {row.top_topic} ({row.top_topic_share}%)
            </span>
          </div>
        ))}
      </div>
      <div className="field-label">
        <span>Audience Overlap</span>
        <span className="field-label__count">shared commenters, Jaccard similarity</span>
      </div>
      <div className="script-list">
        {data.audience_overlap.length === 0 && <div className="script-empty">No overlapping commenters found among top channels.</div>}
        {data.audience_overlap.map((row, i) => (
          <div className="script-row" key={i}>
            <span className="script-row__topic">{row.channel_a} × {row.channel_b}</span>
            <span className="script-row__status">{row.overlap}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function QuestionsView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Audience Question Clusters</span>
        <span className="field-label__count">TF-IDF + KMeans</span>
      </div>
      <div className="script-list">
        {data.clusters.map((cluster) => (
          <div key={cluster.cluster} className="script-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.35rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="script-row__topic" style={{ fontWeight: 600 }}>
                {cluster.top_terms.join(', ')}
              </span>
              <span className="script-row__status">{cluster.size} comments</span>
            </div>
            {cluster.example_comments.map((text, i) => (
              <span key={i} style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{text}</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function RecommendationsView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  if (!data.recommendation) return <div className="script-empty">{data.reason}</div>;
  const r = data.recommendation;
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Recommended Next Video</span>
      </div>
      <div className="alert alert--success">
        <div style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>{r.suggested_title}</div>
        <div style={{ fontSize: '0.8rem' }}>Topic: {r.suggested_topic}</div>
        <div style={{ fontSize: '0.8rem' }}>{r.reason}</div>
        <div style={{ fontSize: '0.8rem', marginTop: '0.4rem' }}>
          Expected demand: {r.expected_demand} comment mentions · Expected views: {r.expected_views.toLocaleString()} · Confidence: {r.confidence}
        </div>
      </div>
    </div>
  );
}

const VIEWS = {
  overview: OverviewView,
  intent: IntentView,
  topics: TopicsView,
  demand: DemandView,
  videos: VideosView,
  gaps: GapsView,
  mkgi: MkgiView,
  trends: TrendView,
  competitors: CompetitorsView,
  questions: QuestionsView,
  recommendations: RecommendationsView,
};

export default function MarriageAnalysisPanel() {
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
        <span>Marriage Analysis</span>
        <span className="field-label__count">824 marriage-related comments · local ML, no external API</span>
      </div>

      <ResearchNote question="Is there unmet demand for marriage-related content, and what should the next video cover?">
        <p>
          All sections run against comments/videos classified as marriage-intent (TF-IDF +
          logistic regression / multi-label classifiers, local — no external API).
        </p>
        <dl className="research-note__list">
          <dt>Overview</dt>
          <dd>How marriage videos perform vs. the channel average, plus a sample of marriage-intent comments.</dd>
          <dt>Marriage Intent Detection</dt>
          <dd>Classifier's confidence breakdown — how sure it is a comment is genuinely about marriage.</dd>
          <dt>Marriage Topics</dt>
          <dd>Sub-topic share of marriage comments (e.g. matchmaking, compatibility) with 30-day growth.</dd>
          <dt>Marriage Demand</dt>
          <dd>What share of all comments are marriage-related, broken down by channel and unique commenters.</dd>
          <dt>Marriage Videos</dt>
          <dd>Which videos generate the most marriage discussion, by comment density per 1,000 comments.</dd>
          <dt>Gap Analysis</dt>
          <dd>Gap score = demand (comments asking) ÷ supply (videos made). Highest score = biggest opportunity.</dd>
          <dt>Marriage Knowledge Gap Index (MKGI)</dt>
          <dd>(demand × growth × engagement) ÷ existing videos — a weighted version of the gap score that also rewards fast-growing, high-engagement topics.</dd>
          <dt>Trend Analysis</dt>
          <dd>Comment volume over time plus topics that are emerging or declining in growth rate.</dd>
          <dt>Competitor Analysis</dt>
          <dd>Other channels ranked by marriage-discussion share, plus audience overlap (Jaccard similarity of shared commenters).</dd>
          <dt>Audience Question Clustering</dt>
          <dd>Comments grouped into clusters (TF-IDF + KMeans) by the actual questions being asked.</dd>
          <dt>Recommendation Engine</dt>
          <dd>A single suggested next video — topic, title, and expected demand/views — synthesized from the sections above.</dd>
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
