import { useState } from 'react';
import GraphView from './GraphView.jsx';
import ResearchNote from '../../shared/ResearchNote.jsx';
import {
  askGraphQuery,
  fetchCentrality,
  fetchCommunities,
  fetchConnectedComponents,
  fetchCooccurrence,
  fetchNetwork,
  fetchPagerank,
  fetchSimilarity,
} from './knowledgeGraphClient.js';

const SECTIONS = [
  { id: 'topic-network', label: 'Topic Network', kind: 'graph', load: () => fetchNetwork('topic-network') },
  { id: 'channel-video-topic', label: 'Channel → Video → Topic', kind: 'graph', load: () => fetchNetwork('channel-video-topic') },
  { id: 'audience', label: 'Audience Network', kind: 'graph', load: () => fetchNetwork('audience') },
  { id: 'competitor', label: 'Competitor Network', kind: 'graph', load: () => fetchNetwork('competitor') },
  { id: 'recommendation', label: 'Recommendation Graph', kind: 'graph', load: () => fetchNetwork('recommendation') },
  { id: 'pagerank', label: 'PageRank', kind: 'list', load: fetchPagerank },
  { id: 'centrality', label: 'Centrality', kind: 'list', load: fetchCentrality },
  { id: 'communities', label: 'Community Detection', kind: 'list', load: fetchCommunities },
  { id: 'components', label: 'Connected Components', kind: 'list', load: fetchConnectedComponents },
  { id: 'similarity', label: 'Channel Similarity', kind: 'list', load: () => fetchSimilarity('Channel') },
  { id: 'cooccurrence', label: 'Topic Co-occurrence', kind: 'list', load: fetchCooccurrence },
  { id: 'query', label: 'AI Queries', kind: 'query' },
];

function NotPopulated({ data }) {
  return <div className="script-empty">{data.message}</div>;
}

function PagerankView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  const max = Math.max(...data.ranking.map((r) => r.score), 0.0001);
  return (
    <div className="script-list">
      {data.ranking.map((row) => (
        <div className="script-row" key={row.id}>
          <span className="script-row__topic">[{row.type}] {row.label}</span>
          <span className="script-row__status">{(row.score / max * 100).toFixed(0)}%</span>
        </div>
      ))}
    </div>
  );
}

function CentralityView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-list">
      {data.ranking.map((row) => (
        <div className="script-row" key={row.id}>
          <span className="script-row__topic">[{row.type}] {row.label}</span>
          <span className="script-row__status">deg {row.degree_centrality} · betw {row.betweenness_centrality}</span>
        </div>
      ))}
    </div>
  );
}

function CommunitiesView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-list">
      {data.communities.map((c) => (
        <div key={c.community} className="script-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.3rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="script-row__topic" style={{ fontWeight: 600 }}>Community {c.community}</span>
            <span className="script-row__status">{c.size} members</span>
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
            {Object.entries(c.type_breakdown).map(([t, n]) => `${t}: ${n}`).join(' · ')}
          </span>
          <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
            {c.sample_members.map((m) => m.label).join(', ')}
          </span>
        </div>
      ))}
    </div>
  );
}

function ComponentsView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-list">
      {data.components.map((c) => (
        <div key={c.component} className="script-row">
          <span className="script-row__topic">Component {c.component} — {c.sample_members.map((m) => m.label).join(', ')}</span>
          <span className="script-row__status">{c.size} nodes</span>
        </div>
      ))}
    </div>
  );
}

function SimilarityView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-list">
      {data.pairs.length === 0 && <div className="script-empty">No similar pairs found.</div>}
      {data.pairs.map((p, i) => (
        <div className="script-row" key={i}>
          <span className="script-row__topic">{p.a.label} × {p.b.label}</span>
          <span className="script-row__status">{p.similarity}</span>
        </div>
      ))}
    </div>
  );
}

function CooccurrenceView({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return (
    <div className="script-list">
      {data.pairs.map((p, i) => (
        <div className="script-row" key={i}>
          <span className="script-row__topic">{p.topic_a} × {p.topic_b}</span>
          <span className="script-row__status">{p.weight} shared comments</span>
        </div>
      ))}
    </div>
  );
}

function GraphSection({ data }) {
  if (!data.populated) return <NotPopulated data={data} />;
  return <GraphView nodes={data.nodes} edges={data.edges} />;
}

function QuerySection() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const examples = [
    'Which marriage topic has the largest knowledge gap?',
    'Which topics frequently occur together?',
    'What should the next marriage video cover?',
    'Why was that recommendation generated?',
  ];

  const submit = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const result = await askGraphQuery(question);
      setAnswer(result);
    } catch (err) {
      setError(err.message ?? 'Query failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="script-panel">
      <form onSubmit={submit} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
        <input
          className="text-input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask the knowledge graph a question..."
          style={{ flex: 1 }}
        />
        <button type="submit" className="btn-record" disabled={loading}>
          {loading ? 'Asking...' : 'Ask'}
        </button>
      </form>
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {examples.map((ex) => (
          <button
            type="button"
            key={ex}
            onClick={() => setQuestion(ex)}
            style={{
              fontSize: '0.72rem', color: 'var(--muted)', background: 'var(--surface)',
              border: '1px solid var(--line)', borderRadius: '6px', padding: '0.25rem 0.5rem', cursor: 'pointer',
            }}
          >
            {ex}
          </button>
        ))}
      </div>
      {error && <div className="alert">{error}</div>}
      {answer && (
        <div className="alert alert--success">{answer.answer}</div>
      )}
    </div>
  );
}

const LIST_VIEWS = {
  pagerank: PagerankView,
  centrality: CentralityView,
  communities: CommunitiesView,
  components: ComponentsView,
  similarity: SimilarityView,
  cooccurrence: CooccurrenceView,
};

export default function KnowledgeGraphPanel() {
  const [selectedId, setSelectedId] = useState(null);
  const [cache, setCache] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSelect = async (section) => {
    setSelectedId(section.id);
    setError(null);
    if (section.kind === 'query' || cache[section.id]) return;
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

  const selectedSection = SECTIONS.find((s) => s.id === selectedId);
  const data = selectedId ? cache[selectedId] : null;

  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Knowledge Graph</span>
        <span className="field-label__count">marriage entities & relationships · local NetworkX, no external API</span>
      </div>

      <ResearchNote question="How are topics, channels, and viewers connected, and which nodes matter most?">
        <p>
          A graph of channels, videos, topics, and viewers built from the dataset (NetworkX, run
          locally — no external API). Nodes are entities, edges are relationships (e.g. "video
          covers topic", "viewer commented on video").
        </p>
        <dl className="research-note__list">
          <dt>Topic / Channel-Video-Topic / Audience / Competitor / Recommendation Network</dt>
          <dd>Visual node-and-edge graphs of that slice of the data — zoom in to see how entities link up.</dd>
          <dt>PageRank</dt>
          <dd>Influence score per node based on how many important nodes link to it — higher score = more central to the network.</dd>
          <dt>Centrality</dt>
          <dd>Degree centrality (how many direct connections) and betweenness centrality (how often a node sits on the shortest path between others, i.e. acts as a bridge).</dd>
          <dt>Community Detection</dt>
          <dd>Clusters of nodes that connect to each other more than to the rest of the graph — natural topic/audience groupings.</dd>
          <dt>Connected Components</dt>
          <dd>Fully isolated sub-graphs — entities with no path connecting them to the main network.</dd>
          <dt>Channel Similarity</dt>
          <dd>Channel pairs ranked by shared topics/audience — a similarity score, higher = more alike.</dd>
          <dt>Topic Co-occurrence</dt>
          <dd>Topic pairs ranked by how many comments mention both — weight is the shared-comment count.</dd>
          <dt>AI Queries</dt>
          <dd>Ask the graph a question in plain language; answers are derived from the graph structure above, not a general-purpose LLM.</dd>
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
      {selectedSection?.kind === 'query' && <QuerySection />}
      {selectedSection && selectedSection.kind !== 'query' && loading && <div className="script-empty">Loading...</div>}
      {selectedSection?.kind === 'graph' && !loading && data && <GraphSection data={data} />}
      {selectedSection?.kind === 'list' && !loading && data && (() => {
        const ListComponent = LIST_VIEWS[selectedSection.id];
        return <ListComponent data={data} />;
      })()}
      {!selectedId && <div className="script-empty">Select a graph or analysis to explore.</div>}
    </div>
  );
}
