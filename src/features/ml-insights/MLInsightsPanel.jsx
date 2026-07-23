import { useState } from 'react';
import {
  fetchCadenceBenchmark,
  fetchCommentDemand,
  fetchTitlePredictorImportances,
  fetchTopicGaps,
  fetchTopicTrends,
  predictTitleViews,
} from './mlClient.js';
import ResearchNote from '../../shared/ResearchNote.jsx';

const INSIGHTS = [
  { id: 'title-predictor', label: 'Title → Views Predictor', load: fetchTitlePredictorImportances },
  { id: 'topic-trends', label: 'Topic Keyword Trends', load: fetchTopicTrends },
  { id: 'comment-demand', label: 'Comment Demand Mining', load: fetchCommentDemand },
  { id: 'topic-gaps', label: 'Underserved Topic Gaps', load: fetchTopicGaps },
  { id: 'cadence-benchmark', label: 'Posting Cadence Benchmark', load: fetchCadenceBenchmark },
];

function BarRow({ label, value, max, valueLabel }) {
  const pct = max > 0 ? Math.max((value / max) * 100, 2) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.35rem 0' }}>
      <span style={{ flex: '0 0 220px', fontSize: '0.85rem', color: 'var(--mist)' }}>{label}</span>
      <div style={{ flex: 1, background: 'var(--surface)', borderRadius: '4px', overflow: 'hidden', height: '10px' }}>
        <div style={{ width: `${pct}%`, background: 'var(--copper)', height: '100%' }} />
      </div>
      <span style={{ flex: '0 0 90px', textAlign: 'right', fontSize: '0.8rem', color: 'var(--muted)' }}>
        {valueLabel ?? value}
      </span>
    </div>
  );
}

function TitlePredictorView({ data }) {
  const [title, setTitle] = useState('');
  const [subscribers, setSubscribers] = useState('');
  const [prediction, setPrediction] = useState(null);
  const [predicting, setPredicting] = useState(false);
  const [error, setError] = useState(null);

  const handlePredict = async (e) => {
    e.preventDefault();
    setPredicting(true);
    setError(null);
    try {
      const result = await predictTitleViews(title, subscribers ? Number(subscribers) : null);
      setPrediction(result);
    } catch (err) {
      setError(err.message ?? 'Prediction failed');
    } finally {
      setPredicting(false);
    }
  };

  const maxImportance = Math.max(...data.map((d) => d.importance), 0.0001);

  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Title → Views Predictor</span>
      </div>

      <form onSubmit={handlePredict} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1rem' }}>
        <label className="field">
          <span className="field__label">Candidate title</span>
          <input
            className="text-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. 2026 අගෝස්තු සිංහ ලග්නයට මහා ධන යෝග"
          />
        </label>
        <label className="field">
          <span className="field__label">Channel subscriber count (optional)</span>
          <input
            className="text-input"
            value={subscribers}
            onChange={(e) => setSubscribers(e.target.value)}
            placeholder="defaults to dataset median"
          />
        </label>
        <button type="submit" className="btn-record" disabled={predicting || !title.trim()}>
          {predicting ? 'Predicting...' : 'Predict Views'}
        </button>
      </form>

      {error && <div className="alert">{error}</div>}

      {prediction && (
        <div className="alert alert--success" style={{ marginBottom: '1rem' }}>
          Predicted views: <strong>{prediction.predicted_views.toLocaleString()}</strong>
          {prediction.detected_keywords.length > 0 && (
            <div style={{ marginTop: '0.4rem', fontSize: '0.8rem' }}>
              Detected topics: {prediction.detected_keywords.join(', ')}
            </div>
          )}
        </div>
      )}

      <div className="field-label">
        <span>What drives views (model feature importance)</span>
      </div>
      <div className="script-list">
        {data.map((row) => (
          <BarRow key={row.feature} label={row.feature} value={row.importance} max={maxImportance} valueLabel={row.importance.toFixed(3)} />
        ))}
      </div>
    </div>
  );
}

function TopicTrendsView({ data }) {
  const max = Math.max(...data.map((d) => d.avg_views), 1);
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Topic Keyword Trends</span>
        <span className="field-label__count">{data.length} keywords</span>
      </div>
      <div className="script-list">
        {data.map((row) => (
          <BarRow
            key={row.keyword}
            label={row.keyword}
            value={row.avg_views}
            max={max}
            valueLabel={`${Math.round(row.avg_views).toLocaleString()} avg (${row.video_count} vids)`}
          />
        ))}
      </div>
    </div>
  );
}

function CommentDemandView({ data }) {
  const maxTopic = Math.max(...data.top_topics_requested.map((d) => d.mentions), 1);
  const maxWord = Math.max(...data.top_words.map((d) => d.weighted_score), 1);
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Topics most requested in comments</span>
      </div>
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        {data.top_topics_requested.map((row) => (
          <BarRow key={row.keyword} label={row.keyword} value={row.mentions} max={maxTopic} valueLabel={`${row.mentions} mentions`} />
        ))}
      </div>
      <div className="field-label">
        <span>Top comment words (like-weighted)</span>
      </div>
      <div className="script-list">
        {data.top_words.slice(0, 15).map((row) => (
          <BarRow key={row.word} label={row.word} value={row.weighted_score} max={maxWord} valueLabel={row.weighted_score.toLocaleString()} />
        ))}
      </div>
    </div>
  );
}

function TopicGapsView({ data }) {
  const max = Math.max(...data.map((d) => d.gap_score), 1);
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Underserved Topic Gaps</span>
        <span className="field-label__count">demand ÷ coverage, highest opportunity first</span>
      </div>
      <div className="script-list">
        {data.map((row) => (
          <BarRow
            key={row.keyword}
            label={row.keyword}
            value={row.gap_score}
            max={max}
            valueLabel={`${row.comment_mentions} asked / ${row.video_mentions} made`}
          />
        ))}
      </div>
    </div>
  );
}

function CadenceBenchmarkView({ data }) {
  const maxBucketViews = Math.max(...data.bucket_stats.map((d) => d.avg_views_per_video), 1);
  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Avg views/video by subscriber bucket</span>
      </div>
      <div className="script-list" style={{ marginBottom: '1.5rem' }}>
        {data.bucket_stats.map((row) => (
          <BarRow
            key={row.bucket}
            label={row.bucket}
            value={row.avg_views_per_video}
            max={maxBucketViews}
            valueLabel={`${Math.round(row.avg_views_per_video).toLocaleString()} (${row.channels} ch, ${row.avg_videos_per_month}/mo)`}
          />
        ))}
      </div>
      <div className="field-label">
        <span>Top channels by avg views/video</span>
      </div>
      <div className="script-list">
        {data.top_channels.map((row, i) => (
          <div className="script-row" key={i}>
            <span className="script-row__topic">{row.title}</span>
            <span className="script-row__status">
              {row.subscriber_count?.toLocaleString()} subs · {row.video_count} vids · {row.videos_per_month}/mo · {Math.round(row.avg_views).toLocaleString()} avg views
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const VIEWS = {
  'title-predictor': TitlePredictorView,
  'topic-trends': TopicTrendsView,
  'comment-demand': CommentDemandView,
  'topic-gaps': TopicGapsView,
  'cadence-benchmark': CadenceBenchmarkView,
};

export default function MLInsightsPanel() {
  const [selectedId, setSelectedId] = useState(null);
  const [cache, setCache] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSelect = async (insight) => {
    setSelectedId(insight.id);
    setError(null);
    if (cache[insight.id]) return;
    setLoading(true);
    try {
      const result = await insight.load();
      setCache((prev) => ({ ...prev, [insight.id]: result }));
    } catch (err) {
      setError(err.message ?? 'Failed to load insight');
    } finally {
      setLoading(false);
    }
  };

  const ViewComponent = selectedId ? VIEWS[selectedId] : null;
  const data = selectedId ? cache[selectedId] : null;

  return (
    <div className="script-panel">
      <div className="field-label">
        <span>ML Insights</span>
      </div>

      <ResearchNote question="What actually drives views — titles, topics, or posting cadence — and where's the untapped demand?">
        <p>
          Five models trained on the channel/video/comment dataset (scikit-learn, run locally —
          no external API calls). Pick one below to run it.
        </p>
        <dl className="research-note__list">
          <dt>Title → Views Predictor</dt>
          <dd>
            Random-forest regression on title text + subscriber count. The bar chart is
            feature importance — how much each keyword/feature moves the model's prediction.
            Type a candidate title to get a predicted view count.
          </dd>
          <dt>Topic Keyword Trends</dt>
          <dd>Average views per video, grouped by keyword found in the title — which topics already perform well.</dd>
          <dt>Comment Demand Mining</dt>
          <dd>Topics and words viewers bring up unprompted in comments, weighted by likes — what people are asking for regardless of what's been made.</dd>
          <dt>Underserved Topic Gaps</dt>
          <dd>Gap score = comment demand ÷ existing video coverage. High score = viewers ask about it often, few videos cover it.</dd>
          <dt>Posting Cadence Benchmark</dt>
          <dd>Avg views per video and upload frequency, bucketed by subscriber size — is posting more actually correlated with more views at your channel's scale.</dd>
        </dl>
      </ResearchNote>

      <div className="script-list" style={{ marginBottom: '1rem' }}>
        {INSIGHTS.map((insight) => (
          <button
            type="button"
            key={insight.id}
            className={`script-row script-row--clickable${insight.id === selectedId ? ' script-row--selected' : ''}`}
            onClick={() => handleSelect(insight)}
          >
            <span className="script-row__topic">{insight.label}</span>
          </button>
        ))}
      </div>

      {error && <div className="alert">{error}</div>}
      {selectedId && loading && <div className="script-empty">Loading...</div>}
      {selectedId && !loading && data && ViewComponent && <ViewComponent data={data} />}
      {!selectedId && <div className="script-empty">Select an insight to run it against the channel/video/comment dataset.</div>}
    </div>
  );
}
