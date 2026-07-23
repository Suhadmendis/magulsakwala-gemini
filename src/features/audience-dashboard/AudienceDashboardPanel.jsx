import { useEffect, useState } from 'react';
import StatCard from './charts/StatCard.jsx';
import PieChart from './charts/PieChart.jsx';
import { HBarChart, StackedBarChart } from './charts/BarChart.jsx';
import LineChart from './charts/LineChart.jsx';
import ScatterChart from './charts/ScatterChart.jsx';
import Heatmap from './charts/Heatmap.jsx';
import FunnelChart from './charts/FunnelChart.jsx';
import WordCloud from './charts/WordCloud.jsx';
import { colorFor } from './charts/palette.js';
import ResearchNote from '../../shared/ResearchNote.jsx';
import {
  fetchBirthCompleteness,
  fetchChannelComparison,
  fetchCommentIntelligenceSummary,
  fetchDemographicsOverview,
  fetchDemographicsTopics,
  fetchEmotionDistribution,
  fetchFunnel,
  fetchHeatmap,
  fetchHoroscopeGaps,
  fetchHoroscopeMonthly,
  fetchHoroscopeRecommendation,
  fetchIntentDistribution,
  fetchKpis,
  fetchMarriageGaps,
  fetchMarriageRecommendation,
  fetchMarriageTopics,
  fetchOpportunityMatrix,
  fetchTopicTrend,
  fetchTopQuestions,
  fetchVideoScatter,
  fetchWordCloud,
} from './dashboardClient.js';

function ChartBlock({ title, subtitle, children }) {
  return (
    <div className="script-panel" style={{ marginBottom: '1.75rem' }}>
      <div className="field-label">
        <span>{title}</span>
        {subtitle && <span className="field-label__count">{subtitle}</span>}
      </div>
      {children}
    </div>
  );
}

// ---------- Section 1: Overview ----------
function OverviewSection() {
  const [state, setState] = useState({ loading: true, error: null, kpis: null, intent: null, sentiment: null });

  useEffect(() => {
    Promise.all([fetchKpis(), fetchIntentDistribution(), fetchCommentIntelligenceSummary()])
      .then(([kpis, intent, sentiment]) => setState({ loading: false, error: null, kpis, intent, sentiment }))
      .catch((err) => setState({ loading: false, error: err.message, kpis: null, intent: null, sentiment: null }));
  }, []);

  if (state.loading) return <div className="script-empty">Loading...</div>;
  if (state.error) return <div className="alert">{state.error}</div>;
  const { kpis, intent, sentiment } = state;

  return (
    <>
      <ChartBlock title="Executive KPIs">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <StatCard label="Total Channels" value={kpis.total_channels.toLocaleString()} />
          <StatCard label="Total Videos" value={kpis.total_videos.toLocaleString()} />
          <StatCard label="Total Comments" value={kpis.total_comments.toLocaleString()} />
          <StatCard label="Horoscope Requests" value={kpis.total_horoscope_requests.toLocaleString()} />
          <StatCard label="Marriage Requests" value={kpis.total_marriage_requests.toLocaleString()} />
          <StatCard label="Matchmaking Requests" value={kpis.total_matchmaking_requests.toLocaleString()} />
          <StatCard label="High-Intent Users" value={kpis.high_intent_users.toLocaleString()} />
          <StatCard label="Predicted Male" value={kpis.predicted_male.toLocaleString()} />
          <StatCard label="Predicted Female" value={kpis.predicted_female.toLocaleString()} />
          <StatCard label="Unknown Gender" value={kpis.unknown_gender.toLocaleString()} />
          <StatCard label="Avg Views / Video" value={Math.round(kpis.avg_views_per_video).toLocaleString()} />
          <StatCard label="Engagement Rate" value={`${kpis.engagement_rate_pct}%`} sublabel="comments / views" />
          <StatCard label="Content Gap Score" value={kpis.content_gap_score} sublabel="top MKGI" />
        </div>
      </ChartBlock>

      {intent.populated && (
        <ChartBlock title="Intent Distribution" subtitle="what viewers want most">
          <PieChart data={intent.intent_distribution.map((r) => ({ label: r.label, value: r.count }))} />
        </ChartBlock>
      )}

      {sentiment.populated && (
        <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
          <ChartBlock title="Sentiment Distribution">
            <PieChart size={160} data={sentiment.sentiment.map((r) => ({ label: r.label, value: r.count }))} />
          </ChartBlock>
          <ChartBlock title="Language Distribution" subtitle="language, not verified location">
            <PieChart size={160} data={sentiment.language.map((r) => ({ label: r.label, value: r.count }))} />
          </ChartBlock>
        </div>
      )}
    </>
  );
}

// ---------- Section 2: Demand & Trends ----------
function DemandSection() {
  const [state, setState] = useState({ loading: true, error: null });

  useEffect(() => {
    Promise.all([fetchHoroscopeMonthly(), fetchTopicTrend(), fetchIntentDistribution(), fetchEmotionDistribution()])
      .then(([monthly, trend, intent, emotion]) => setState({ loading: false, error: null, monthly, trend, intent, emotion }))
      .catch((err) => setState({ loading: false, error: err.message }));
  }, []);

  if (state.loading) return <div className="script-empty">Loading...</div>;
  if (state.error) return <div className="alert">{state.error}</div>;
  const { monthly, trend, intent, emotion } = state;

  return (
    <>
      {monthly.populated && (
        <ChartBlock title="Horoscope Demand by Month" subtitle="seasonal demand">
          <LineChart series={[{
            label: 'Horoscope Requests',
            points: monthly.monthly.map((p) => ({ period: p.period, value: p.count })),
          }]} />
        </ChartBlock>
      )}
      {trend.populated && (
        <ChartBlock title="Topic Trend" subtitle="monthly, by category">
          <LineChart series={Object.entries(trend.series).map(([label, points]) => ({
            label,
            points: points.map((p) => ({ period: p.period, value: p.count })),
          }))} />
        </ChartBlock>
      )}
      {intent.populated && (
        <ChartBlock title="Service Demand Comparison">
          <HBarChart data={intent.service_demand.map((r) => ({ label: r.service, value: r.count }))} />
        </ChartBlock>
      )}
      {emotion.populated && (
        <ChartBlock title="Emotion Distribution">
          <PieChart data={emotion.emotions.map((r) => ({ label: r.label, value: r.count }))} />
        </ChartBlock>
      )}
    </>
  );
}

// ---------- Section 3: Marriage & Gender ----------
function MarriageGenderSection() {
  const [state, setState] = useState({ loading: true, error: null });

  useEffect(() => {
    Promise.all([fetchMarriageTopics(), fetchDemographicsOverview(), fetchDemographicsTopics(), fetchBirthCompleteness()])
      .then(([marriageTopics, genderOverview, genderTopics, birth]) =>
        setState({ loading: false, error: null, marriageTopics, genderOverview, genderTopics, birth }))
      .catch((err) => setState({ loading: false, error: err.message }));
  }, []);

  if (state.loading) return <div className="script-empty">Loading...</div>;
  if (state.error) return <div className="alert">{state.error}</div>;
  const { marriageTopics, genderOverview, genderTopics, birth } = state;

  const genderSeries = [
    { key: 'male', label: 'Male', color: colorFor(0) },
    { key: 'female', label: 'Female', color: colorFor(2) },
    { key: 'unknown', label: 'Unknown', color: '#5b6474' },
  ];

  return (
    <>
      {marriageTopics.populated && (
        <ChartBlock title="Marriage Topic Popularity">
          <HBarChart data={marriageTopics.topics.map((r) => ({ label: r.label, value: r.count }))} />
        </ChartBlock>
      )}
      {genderOverview.populated && (
        <ChartBlock title="Gender Prediction Distribution" subtitle={genderOverview.disclaimer}>
          <PieChart data={[
            { label: 'Predicted Male', value: genderOverview.male_count },
            { label: 'Predicted Female', value: genderOverview.female_count },
            { label: 'Unknown', value: genderOverview.unknown_count },
          ]} />
        </ChartBlock>
      )}
      {genderTopics.populated && (
        <ChartBlock title="Gender vs Intent" subtitle="horoscope request types">
          <StackedBarChart
            data={genderTopics.horoscope_topics.map((r) => ({ label: r.topic, series: r }))}
            series={genderSeries}
          />
        </ChartBlock>
      )}
      {birth.populated && (
        <ChartBlock title="Birth Detail Completeness" subtitle={birth.note}>
          <PieChart size={160} data={birth.categories.map((r) => ({ label: r.label, value: r.count }))} />
        </ChartBlock>
      )}
    </>
  );
}

// ---------- Section 4: Content Gaps ----------
function GapsSection() {
  const [state, setState] = useState({ loading: true, error: null });

  useEffect(() => {
    Promise.all([fetchMarriageGaps(), fetchHoroscopeGaps(), fetchOpportunityMatrix(), fetchTopQuestions()])
      .then(([marriageGaps, horoscopeGaps, matrix, questions]) =>
        setState({ loading: false, error: null, marriageGaps, horoscopeGaps, matrix, questions }))
      .catch((err) => setState({ loading: false, error: err.message }));
  }, []);

  if (state.loading) return <div className="script-empty">Loading...</div>;
  if (state.error) return <div className="alert">{state.error}</div>;
  const { marriageGaps, horoscopeGaps, matrix, questions } = state;

  const combinedGaps = [
    ...(marriageGaps.populated ? marriageGaps.gaps : []),
    ...(horoscopeGaps.populated ? horoscopeGaps.gaps : []),
  ].sort((a, b) => b.gap_score - a.gap_score).slice(0, 15);

  const quadrants = matrix.populated
    ? ['High Demand / Low Supply', 'High Demand / High Supply', 'Low Demand / High Supply', 'Low Demand / Low Supply']
      .map((q) => ({ quadrant: q, points: matrix.points.filter((p) => p.quadrant === q) }))
    : [];

  return (
    <>
      {combinedGaps.length > 0 && (
        <ChartBlock title="Content Gap Ranking" subtitle="demand ÷ supply, marriage + horoscope combined">
          <HBarChart data={combinedGaps.map((r) => ({ label: r.topic, value: r.gap_score }))} />
        </ChartBlock>
      )}
      {matrix.populated && (
        <ChartBlock title="Opportunity Matrix" subtitle={`median demand ${matrix.median_demand} · median coverage ${matrix.median_coverage}`}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            {quadrants.map((q) => (
              <div key={q.quadrant} style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: '8px', padding: '0.6rem' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--copper)', marginBottom: '0.3rem' }}>{q.quadrant}</div>
                {q.points.length === 0 && <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>None</div>}
                {q.points.map((p) => (
                  <div key={p.topic} style={{ fontSize: '0.75rem', color: 'var(--mist)' }}>{p.topic}</div>
                ))}
              </div>
            ))}
          </div>
        </ChartBlock>
      )}
      {questions.populated && (
        <ChartBlock title="Top Requested Questions" subtitle="marriage + horoscope clusters, by size">
          <HBarChart data={questions.questions.slice(0, 20).map((q) => ({ label: q.top_terms.join(', ') || q.example.slice(0, 30), value: q.size }))} />
        </ChartBlock>
      )}
    </>
  );
}

// ---------- Section 5: Channels & Videos ----------
function ChannelsVideosSection() {
  const [state, setState] = useState({ loading: true, error: null });

  useEffect(() => {
    Promise.all([fetchChannelComparison(), fetchVideoScatter()])
      .then(([channels, videos]) => setState({ loading: false, error: null, channels, videos }))
      .catch((err) => setState({ loading: false, error: err.message }));
  }, []);

  if (state.loading) return <div className="script-empty">Loading...</div>;
  if (state.error) return <div className="alert">{state.error}</div>;
  const { channels, videos } = state;

  const channelSeries = [
    { key: 'horoscope_requests', label: 'Horoscope Requests', color: colorFor(0) },
    { key: 'marriage_requests', label: 'Marriage Requests', color: colorFor(2) },
  ];

  return (
    <>
      {channels.populated && (
        <ChartBlock title="Channel Comparison" subtitle="top 15 by combined requests">
          <StackedBarChart data={channels.channels.map((r) => ({ label: r.title, series: r }))} series={channelSeries} />
        </ChartBlock>
      )}
      {videos.populated && (
        <ChartBlock title="Video Performance" subtitle="views vs horoscope requests — top-right = high business intent">
          <ScatterChart
            points={videos.videos.map((v) => ({ x: v.view_count, y: v.horoscope_requests, label: v.title }))}
            xLabel="Views"
            yLabel="Horoscope Requests"
          />
        </ChartBlock>
      )}
    </>
  );
}

// ---------- Section 6: Engagement ----------
function EngagementSection() {
  const [state, setState] = useState({ loading: true, error: null });

  useEffect(() => {
    Promise.all([fetchFunnel(), fetchHeatmap(), fetchWordCloud()])
      .then(([funnel, heatmap, wordCloud]) => setState({ loading: false, error: null, funnel, heatmap, wordCloud }))
      .catch((err) => setState({ loading: false, error: err.message }));
  }, []);

  if (state.loading) return <div className="script-empty">Loading...</div>;
  if (state.error) return <div className="alert">{state.error}</div>;
  const { funnel, heatmap, wordCloud } = state;

  return (
    <>
      {funnel.populated && (
        <ChartBlock title="Engagement Funnel" subtitle={funnel.note}>
          <FunnelChart stages={funnel.stages} />
        </ChartBlock>
      )}
      {heatmap.populated && (
        <ChartBlock title="Activity Heatmap" subtitle="comment volume, day × hour">
          <Heatmap cells={heatmap.cells} />
        </ChartBlock>
      )}
      {wordCloud.populated && (
        <ChartBlock title="Word Cloud" subtitle="marriage + horoscope comments">
          <WordCloud words={wordCloud.words} />
        </ChartBlock>
      )}
    </>
  );
}

// ---------- Section 7: Recommendations ----------
function RecommendationCard({ title, data }) {
  if (!data.populated || !data.recommendation) {
    return (
      <ChartBlock title={title}>
        <div className="script-empty">{data.reason || 'Not enough signal yet.'}</div>
      </ChartBlock>
    );
  }
  const r = data.recommendation;
  return (
    <ChartBlock title={title}>
      <div className="alert alert--success">
        <div style={{ fontSize: '1rem', marginBottom: '0.4rem' }}>{r.suggested_title}</div>
        <div style={{ fontSize: '0.8rem' }}>Topic: {r.suggested_topic}</div>
        <div style={{ fontSize: '0.8rem' }}>{r.reason}</div>
        <div style={{ fontSize: '0.8rem', marginTop: '0.3rem' }}>
          Expected demand: {r.expected_demand} · Expected views: {r.expected_views.toLocaleString()} · Confidence: {r.confidence}
        </div>
      </div>
    </ChartBlock>
  );
}

function RecommendationsSection() {
  const [state, setState] = useState({ loading: true, error: null });

  useEffect(() => {
    Promise.all([fetchHoroscopeRecommendation(), fetchMarriageRecommendation()])
      .then(([horoscope, marriage]) => setState({ loading: false, error: null, horoscope, marriage }))
      .catch((err) => setState({ loading: false, error: err.message }));
  }, []);

  if (state.loading) return <div className="script-empty">Loading...</div>;
  if (state.error) return <div className="alert">{state.error}</div>;

  return (
    <>
      <RecommendationCard title="Recommended Next Video — Horoscope" data={state.horoscope} />
      <RecommendationCard title="Recommended Next Video — Marriage" data={state.marriage} />
    </>
  );
}

const SECTIONS = [
  { id: 'overview', label: 'Overview & KPIs', Component: OverviewSection },
  { id: 'demand', label: 'Demand & Trends', Component: DemandSection },
  { id: 'marriage-gender', label: 'Marriage & Gender', Component: MarriageGenderSection },
  { id: 'gaps', label: 'Content Gaps', Component: GapsSection },
  { id: 'channels-videos', label: 'Channels & Videos', Component: ChannelsVideosSection },
  { id: 'engagement', label: 'Engagement', Component: EngagementSection },
  { id: 'recommendations', label: 'Recommendations', Component: RecommendationsSection },
];

export default function AudienceDashboardPanel() {
  const [selectedId, setSelectedId] = useState('overview');
  const selected = SECTIONS.find((s) => s.id === selectedId);
  const SectionComponent = selected?.Component;

  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Astrology Audience Intelligence Dashboard</span>
        <span className="field-label__count">executive KPIs + 20 charts, aggregated from Tools 2–7 · local, no external API</span>
      </div>

      <ResearchNote question="One executive view: how big is the audience, what do they want, and where's the biggest content opportunity?" defaultOpen={false}>
        <p>
          Rolls up every other research tool into one scrollable dashboard — nothing here is
          computed fresh, it's the same underlying stats re-charted for a single-glance view.
        </p>
        <dl className="research-note__list">
          <dt>Overview & KPIs</dt>
          <dd>Headline totals (channels, videos, comments, requests by type, engagement rate) plus intent and sentiment splits.</dd>
          <dt>Demand & Trends</dt>
          <dd>Horoscope demand and topic trend over time, service demand comparison, and emotion distribution.</dd>
          <dt>Marriage & Gender</dt>
          <dd>Marriage topic popularity, predicted gender split, gender-vs-intent breakdown, and birth-detail completeness.</dd>
          <dt>Content Gaps</dt>
          <dd>Combined marriage + horoscope gap ranking (demand ÷ supply), an opportunity matrix (demand vs. coverage quadrants), and top requested questions.</dd>
          <dt>Channels & Videos</dt>
          <dd>Channel comparison by request volume, and a views-vs-horoscope-requests scatter — top-right points are high business intent.</dd>
          <dt>Engagement</dt>
          <dd>Funnel from views to comments to requests, a day×hour comment-volume heatmap, and a word cloud of marriage/horoscope comments.</dd>
          <dt>Recommendations</dt>
          <dd>The single best next-video suggestion for horoscope and for marriage content, each with expected demand/views/confidence.</dd>
        </dl>
      </ResearchNote>

      <div className="script-list" style={{ marginBottom: '1rem', flexDirection: 'row', flexWrap: 'wrap', display: 'flex' }}>
        {SECTIONS.map((section) => (
          <button
            type="button"
            key={section.id}
            className={`script-row script-row--clickable${section.id === selectedId ? ' script-row--selected' : ''}`}
            style={{ flex: '0 0 auto' }}
            onClick={() => setSelectedId(section.id)}
          >
            <span className="script-row__topic">{section.label}</span>
          </button>
        ))}
      </div>
      <div style={{ maxHeight: '70vh', overflowY: 'auto', paddingRight: '0.5rem' }}>
        {SectionComponent && <SectionComponent key={selectedId} />}
      </div>
    </div>
  );
}
