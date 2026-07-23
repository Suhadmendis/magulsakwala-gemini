import { useState } from 'react';
import ChannelList from '../../features/youtube-researcher/ChannelList.jsx';
import MLInsightsPanel from '../../features/ml-insights/MLInsightsPanel.jsx';
import CommentIntelligencePanel from '../../features/comment-intelligence/CommentIntelligencePanel.jsx';
import IntentAnalysisPanel from '../../features/intent-analysis/IntentAnalysisPanel.jsx';
import KnowledgeGraphPanel from '../../features/knowledge-graph/KnowledgeGraphPanel.jsx';
import HoroscopeDemandPanel from '../../features/horoscope-demand/HoroscopeDemandPanel.jsx';
import DemographicsPanel from '../../features/commenter-demographics/DemographicsPanel.jsx';
import AudienceDashboardPanel from '../../features/audience-dashboard/AudienceDashboardPanel.jsx';

const TOOLS = [
  { id: 1, label: 'Channel Stats' },
  { id: 2, label: 'ML' },
  { id: 3, label: 'Comment Intelligence' },
  { id: 4, label: 'Intent Analysis' },
  { id: 5, label: 'Knowledge Graph' },
  { id: 6, label: 'Horoscope Demand Intelligence' },
  { id: 7, label: 'Commenter Demographics' },
  { id: 8, label: 'Audience Dashboard' },
  ...Array.from({ length: 2 }, (_, i) => ({ id: i + 9, label: `Tool ${i + 9}` })),
];

export default function YoutubeResearcherScreen() {
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSelect = (tool) => {
    setSelectedId(tool.id);
    if ([1, 2, 3, 4, 5, 6, 7, 8].includes(tool.id)) return;
    setLoading(true);
    // TODO: replace with real tool call once each research action is defined.
    setTimeout(() => setLoading(false), 600);
  };

  const selectedTool = TOOLS.find((tool) => tool.id === selectedId);

  return (
    <div className="dashboard-shell">
      <div className="short-videos">
        <div className="short-videos__sidebar">
          <div className="field-label">
            <span>Tools</span>
          </div>
          <div className="script-list">
            {TOOLS.map((tool) => (
              <button
                type="button"
                key={tool.id}
                className={`script-row script-row--clickable${
                  tool.id === selectedId ? ' script-row--selected' : ''
                }`}
                onClick={() => handleSelect(tool)}
              >
                <span className="script-row__topic">{tool.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="short-videos__detail">
          {!selectedTool && <div className="script-empty">Select a tool to begin.</div>}
          {selectedTool?.id === 1 && <ChannelList />}
          {selectedTool?.id === 2 && <MLInsightsPanel />}
          {selectedTool?.id === 3 && <CommentIntelligencePanel />}
          {selectedTool?.id === 4 && <IntentAnalysisPanel />}
          {selectedTool?.id === 5 && <KnowledgeGraphPanel />}
          {selectedTool?.id === 6 && <HoroscopeDemandPanel />}
          {selectedTool?.id === 7 && <DemographicsPanel />}
          {selectedTool?.id === 8 && <AudienceDashboardPanel />}
          {selectedTool && ![1, 2, 3, 4, 5, 6, 7, 8].includes(selectedTool.id) && loading && (
            <div className="script-empty">Loading...</div>
          )}
          {selectedTool && ![1, 2, 3, 4, 5, 6, 7, 8].includes(selectedTool.id) && !loading && (
            <div className="script-empty">{selectedTool.label} — coming soon.</div>
          )}
        </div>
      </div>
    </div>
  );
}
